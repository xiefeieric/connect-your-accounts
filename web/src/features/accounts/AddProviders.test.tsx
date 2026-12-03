import { screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { monzoMissing, nestMissing, overviewOf, startingOverview } from '../../test/fixtures'
import { notice, pageHasLoaded, shownProviders } from '../../test/page'
import { renderWithQueryClient } from '../../test/render'
import { heldAnswer, problem, server, serverNowAnswers } from '../../test/server'
import { AccountsPage } from './AccountsPage'

// The server offers Aviva, Monzo and Nest Pensions. Barclays is known too, but already added.

async function openTheDialog(user: UserEvent): Promise<HTMLElement> {
  renderWithQueryClient(<AccountsPage />)
  await pageHasLoaded()
  return openTheDialogAgain(user)
}

/** Opens the dialog and returns it at once, before the list of providers has arrived. */
async function openTheDialogAgain(user: UserEvent): Promise<HTMLElement> {
  await user.click(screen.getByRole('button', { name: 'Add providers' }))
  return screen.getByRole('dialog', { name: 'Add providers' })
}

async function startToAddMonzo(user: UserEvent): Promise<HTMLElement> {
  const dialog = await openTheDialog(user)
  await user.click(await within(dialog).findByRole('checkbox', { name: 'Monzo' }))
  await user.click(within(dialog).getByRole('button', { name: 'Add 1 provider' }))
  return dialog
}

/**
 * A browser closes the dialog when the client presses Escape, also while a request is in flight.
 * jsdom does not, so the test closes the dialog itself.
 */
function closeAsEscapeDoes(): void {
  screen.getByRole<HTMLDialogElement>('dialog', { name: 'Add providers' }).close()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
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
      http.get(
        '/api/providers',
        () => problem(500, 'Something went wrong on our side. Please try again.'),
        {
          once: true,
        },
      ),
    )
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'We could not load the providers. Something went wrong on our side. Please try again.',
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

  it('does not offer a provider again after the client has added it', async () => {
    server.use(
      http.post('/api/accounts', () => {
        serverNowAnswers(overviewOf([...startingOverview.accounts, monzoMissing]))
        return HttpResponse.json([monzoMissing], { status: 201 })
      }),
    )
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)
    await user.click(await within(dialog).findByRole('checkbox', { name: 'Monzo' }))
    await user.click(within(dialog).getByRole('button', { name: 'Add 1 provider' }))
    await screen.findByText('Monzo added.')

    const reopened = await openTheDialogAgain(user)

    await within(reopened).findByRole('checkbox', { name: 'Aviva' })
    expect(offeredProviders(reopened)).toEqual(['Aviva', 'Nest Pensions'])
  })

  it('never shows the list from the last time when the dialog opens again', async () => {
    const user = userEvent.setup()
    const dialog = await openTheDialog(user)
    await within(dialog).findByRole('checkbox', { name: 'Monzo' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    // Monzo is added somewhere else, for example in another browser tab, and the next read of
    // the providers is slow. A handler that returns nothing passes the request to the next one.
    serverNowAnswers(overviewOf([...startingOverview.accounts, monzoMissing]))
    server.use(
      http.get('/api/providers', async () => {
        await delay(100)
      }),
    )

    const reopened = await openTheDialogAgain(user)

    expect(within(reopened).getByText('Loading providers…')).toBeInTheDocument()
    expect(offeredProviders(reopened)).toEqual([])
    await within(reopened).findByRole('checkbox', { name: 'Aviva' })
    expect(offeredProviders(reopened)).toEqual(['Aviva', 'Nest Pensions'])
  })

  it('says on the page that the providers were added when the client closed the dialog first', async () => {
    const answer = heldAnswer()
    server.use(
      http.post('/api/accounts', async () => {
        await answer.isAllowed
        serverNowAnswers(overviewOf([...startingOverview.accounts, monzoMissing]))
        return HttpResponse.json([monzoMissing], { status: 201 })
      }),
    )
    const user = userEvent.setup()
    await startToAddMonzo(user)

    closeAsEscapeDoes()
    answer.allow()

    expect(await screen.findByText('Monzo added.')).toBe(notice())
    expect(shownProviders()).toContain('Monzo')
  })

  it('does not say that the add failed when it got no answer', async () => {
    server.use(http.post('/api/accounts', () => HttpResponse.error()))
    const user = userEvent.setup()
    const dialog = await startToAddMonzo(user)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'We could not confirm that the providers were added. We could not reach the server.',
    )
  })

  it('lists the providers when the server added them but the answer was lost', async () => {
    server.use(
      http.post('/api/accounts', () => {
        serverNowAnswers(overviewOf([...startingOverview.accounts, monzoMissing]))
        return HttpResponse.error()
      }),
    )
    const user = userEvent.setup()
    const dialog = await startToAddMonzo(user)

    await within(dialog).findByRole('alert')
    // The page reads the accounts again after a failure too, so it shows what the server holds.
    await waitFor(() => expect(shownProviders()).toContain('Monzo'))
  })

  it('does not open the dialog again while the providers are being added', async () => {
    const answer = heldAnswer()
    server.use(
      http.post('/api/accounts', async () => {
        await answer.isAllowed
        serverNowAnswers(overviewOf([...startingOverview.accounts, monzoMissing]))
        return HttpResponse.json([monzoMissing], { status: 201 })
      }),
    )
    const user = userEvent.setup()
    await startToAddMonzo(user)
    closeAsEscapeDoes()

    await user.click(screen.getByRole('button', { name: 'Add providers' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    answer.allow()
    await screen.findByText('Monzo added.')

    await user.click(screen.getByRole('button', { name: 'Add providers' }))
    expect(screen.getByRole('dialog', { name: 'Add providers' })).toBeInTheDocument()
  })

  it('reports on the page a failure that arrives after the client closed the dialog', async () => {
    const answer = heldAnswer()
    server.use(
      http.post('/api/accounts', async () => {
        await answer.isAllowed
        return problem(409, 'Already in your list: Monzo.')
      }),
    )
    const user = userEvent.setup()
    await startToAddMonzo(user)

    closeAsEscapeDoes()
    answer.allow()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The providers were not added. Already in your list: Monzo.',
    )
  })

  it('does not repeat on the page a failure that the dialog showed', async () => {
    server.use(http.post('/api/accounts', () => problem(409, 'Already in your list: Monzo.')))
    const user = userEvent.setup()
    const dialog = await startToAddMonzo(user)
    await within(dialog).findByRole('alert')

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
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
