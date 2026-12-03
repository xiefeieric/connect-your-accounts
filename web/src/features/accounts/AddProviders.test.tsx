import { screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { monzoMissing, nestMissing, overviewOf, startingOverview } from '../../test/fixtures'
import { notice, pageHasLoaded, shownProviders } from '../../test/page'
import { renderWithQueryClient } from '../../test/render'
import { problem, server, serverNowAnswers } from '../../test/server'
import { AccountsPage } from './AccountsPage'

// The server offers Aviva, Monzo and Nest Pensions. Barclays is known too, but already added.

async function openTheDialog(user: UserEvent): Promise<HTMLElement> {
  renderWithQueryClient(<AccountsPage />)
  await pageHasLoaded()
  await user.click(screen.getByRole('button', { name: 'Add providers' }))
  return screen.findByRole('dialog', { name: 'Add providers' })
}

function offeredProviders(dialog: HTMLElement): (string | null)[] {
  return within(dialog)
    .queryAllByRole('checkbox')
    .map((checkbox) => checkbox.closest('label')?.textContent ?? null)
}

describe('adding providers', () => {
  it('offers the known providers that the client has not added yet', async () => {
    const dialog = await openTheDialog(userEvent.setup())

    await within(dialog).findByRole('checkbox', { name: 'Monzo' })
    expect(offeredProviders(dialog)).toEqual(['Aviva', 'Monzo', 'Nest Pensions'])
  })

  it('narrows the list as the client types in the search box', async () => {
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)
    await within(dialog).findByRole('checkbox', { name: 'Monzo' })

    await user.type(within(dialog).getByLabelText('Search providers'), 'NEST')
    expect(offeredProviders(dialog)).toEqual(['Nest Pensions'])

    await user.type(within(dialog).getByLabelText('Search providers'), 'zzz')
    expect(offeredProviders(dialog)).toEqual([])
    expect(within(dialog).getByText('No providers match "NESTzzz".')).toBeInTheDocument()
  })

  it('adds several providers with one request, and keeps a choice that the search has hidden', async () => {
    const sentBodies: unknown[] = []
    server.use(
      http.post('/api/accounts', async ({ request }) => {
        sentBodies.push(await request.json())
        serverNowAnswers(overviewOf([...startingOverview.accounts, monzoMissing, nestMissing]))
        return HttpResponse.json([monzoMissing, nestMissing], { status: 201 })
      }),
    )
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)

    await user.click(await within(dialog).findByRole('checkbox', { name: 'Monzo' }))
    await user.type(within(dialog).getByLabelText('Search providers'), 'nest')
    expect(within(dialog).getByText('Chosen: Monzo')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('checkbox', { name: 'Nest Pensions' }))
    expect(within(dialog).getByText('Chosen: Monzo and Nest Pensions')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Add 2 providers' }))

    expect(await screen.findByText('Monzo and Nest Pensions added.')).toBe(notice())
    expect(sentBodies).toEqual([{ providerIds: ['monzo', 'nest'] }])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(shownProviders()).toEqual([
      'Barclays',
      'HSBC',
      'Vanguard',
      'Fidelity',
      'Monzo',
      'Nest Pensions',
    ])
    expect(screen.getByText('2 of 6 ready')).toBeInTheDocument()
  })

  it('keeps the Add button disabled until the client chooses a provider', async () => {
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)
    const monzo = await within(dialog).findByRole('checkbox', { name: 'Monzo' })

    expect(within(dialog).getByRole('button', { name: 'Add providers' })).toBeDisabled()

    await user.click(monzo)
    expect(within(dialog).getByRole('button', { name: 'Add 1 provider' })).toBeEnabled()

    await user.click(monzo)
    expect(within(dialog).getByRole('button', { name: 'Add providers' })).toBeDisabled()
  })

  it('shows that the providers are being added', async () => {
    server.use(http.post('/api/accounts', () => delay('infinite')))
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)

    await user.click(await within(dialog).findByRole('checkbox', { name: 'Monzo' }))
    await user.click(within(dialog).getByRole('button', { name: 'Add 1 provider' }))

    expect(await within(dialog).findByRole('button', { name: 'Adding…' })).toBeDisabled()
  })

  it('stays open and shows the reason when the server rejects the providers', async () => {
    server.use(http.post('/api/accounts', () => problem(409, 'Already in your list: Monzo.')))
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)

    await user.click(await within(dialog).findByRole('checkbox', { name: 'Monzo' }))
    await user.click(within(dialog).getByRole('button', { name: 'Add 1 provider' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The providers were not added. Already in your list: Monzo.',
    )
    expect(screen.getByRole('dialog', { name: 'Add providers' })).toBeInTheDocument()
  })

  it('shows a failure to load the providers, and loads again when the client asks', async () => {
    server.use(
      http.get('/api/providers', () => problem(500, 'Something went wrong on our side.'), {
        once: true,
      }),
    )
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'We could not load the providers. Something went wrong on our side.',
    )

    await user.click(within(dialog).getByRole('button', { name: 'Try again' }))

    expect(await within(dialog).findByRole('checkbox', { name: 'Monzo' })).toBeInTheDocument()
  })

  it('says so when the client has already added every known provider', async () => {
    server.use(http.get('/api/providers', () => HttpResponse.json([])))
    const dialog = await openTheDialog(userEvent.setup())

    expect(
      await within(dialog).findByText('You have already added every provider we know.'),
    ).toBeInTheDocument()
  })

  it('closes without a change when the client cancels', async () => {
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)

    await user.click(await within(dialog).findByRole('checkbox', { name: 'Monzo' }))
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(shownProviders()).toEqual(['Barclays', 'HSBC', 'Vanguard', 'Fidelity'])
  })
})
