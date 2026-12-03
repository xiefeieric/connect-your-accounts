import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { onlineManager } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { allUploadedOverview, overviewOf } from '../../test/fixtures'
import { pageHasLoaded, row, shownProviders, submitButton } from '../../test/page'
import { renderWithQueryClient } from '../../test/render'
import { problem, server, serverNowAnswers } from '../../test/server'
import { AccountsPage } from './AccountsPage'

// The server starts with Barclays (Uploaded), HSBC (Missing), Vanguard (Outdated) and
// Fidelity (Uploaded): see test/fixtures.ts.

afterEach(() => onlineManager.setOnline(true))

describe('the list of providers', () => {
  it('shows each provider with its status and its statement', async () => {
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    expect(shownProviders()).toEqual(['Barclays', 'HSBC', 'Vanguard', 'Fidelity'])
    expect(within(row('Barclays')).getByText('Uploaded')).toBeInTheDocument()
    expect(within(row('Barclays')).getByText('barclays_statement.pdf')).toBeInTheDocument()
    expect(within(row('Barclays')).getByText(/13 Nov 2026/)).toBeInTheDocument()
    expect(within(row('HSBC')).getByText('Missing')).toBeInTheDocument()
    expect(within(row('HSBC')).getByText('No statement yet')).toBeInTheDocument()
    expect(within(row('Vanguard')).getByText('Outdated')).toBeInTheDocument()
    expect(within(row('Vanguard')).getByText(/more than 3 months old/)).toBeInTheDocument()
  })

  it('says that the list is loading until the answer arrives', async () => {
    renderWithQueryClient(<AccountsPage />)

    expect(screen.getByText('Loading your providers…')).toBeInTheDocument()

    await pageHasLoaded()
    expect(screen.queryByText(/Loading your providers/)).not.toBeInTheDocument()
  })

  it('shows a failure to load, and loads again when the client asks', async () => {
    server.use(
      http.get(
        '/api/accounts',
        () => problem(500, 'Something went wrong on our side. Please try again.'),
        {
          once: true,
        },
      ),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not load your providers. Something went wrong on our side. Please try again.',
    )

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    await pageHasLoaded()
    expect(row('HSBC')).toBeInTheDocument()
  })

  it('shows a failure, not an endless wait, when the browser says that it is offline', async () => {
    onlineManager.setOnline(false)
    server.use(http.get('/api/accounts', () => HttpResponse.error()))
    renderWithQueryClient(<AccountsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not load your providers. We could not reach the server.',
    )
  })

  it('invites the client to add a provider when the list is empty', async () => {
    serverNowAnswers(overviewOf([]))
    renderWithQueryClient(<AccountsPage />)

    expect(await screen.findByText('You have not added any providers yet.')).toBeInTheDocument()
  })
})

describe('readiness', () => {
  it('says how many providers are ready', async () => {
    renderWithQueryClient(<AccountsPage />)

    expect(await screen.findByText('2 of 4 ready')).toBeInTheDocument()
  })

  it('keeps Submit disabled and names each provider that still needs a statement', async () => {
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    expect(submitButton()).toBeDisabled()
    expect(screen.getByText('HSBC is Missing')).toBeInTheDocument()
    expect(screen.getByText('Vanguard is Outdated')).toBeInTheDocument()
  })

  it('follows the readiness that the server sends, not the statuses in the list', async () => {
    // The real server never sends this pair. It shows whose word the page takes: every status
    // says Uploaded, and the readiness says that Fidelity blocks the submit.
    serverNowAnswers({
      ...allUploadedOverview,
      readiness: {
        ready: 3,
        total: 4,
        canSubmit: false,
        blocking: [{ providerId: 'fidelity', providerName: 'Fidelity', status: 'OUTDATED' }],
      },
    })
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    expect(screen.getByText('3 of 4 ready')).toBeInTheDocument()
    expect(screen.getByText('Fidelity is Outdated')).toBeInTheDocument()
    expect(submitButton()).toBeDisabled()
  })

  it('enables Submit when every provider is Uploaded', async () => {
    serverNowAnswers(allUploadedOverview)
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    expect(screen.getByText('4 of 4 ready')).toBeInTheDocument()
    expect(submitButton()).toBeEnabled()
  })

  it('keeps Submit disabled when the client has no providers', async () => {
    serverNowAnswers(overviewOf([]))
    renderWithQueryClient(<AccountsPage />)

    expect(
      await screen.findByText('Add at least one provider before you submit.'),
    ).toBeInTheDocument()
    expect(submitButton()).toBeDisabled()
  })
})

describe('the status filter', () => {
  it('shows only the providers with the chosen status', async () => {
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('radio', { name: /^Missing/ }))
    expect(shownProviders()).toEqual(['HSBC'])

    await user.click(screen.getByRole('radio', { name: /^Uploaded/ }))
    expect(shownProviders()).toEqual(['Barclays', 'Fidelity'])

    await user.click(screen.getByRole('radio', { name: /^All/ }))
    expect(shownProviders()).toEqual(['Barclays', 'HSBC', 'Vanguard', 'Fidelity'])
  })

  it('shows how many providers have each status', async () => {
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    expect(screen.getByRole('radio', { name: 'All (4)' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Missing (1)' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Outdated (1)' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Uploaded (2)' })).toBeInTheDocument()
  })

  it('says so when no provider has the chosen status', async () => {
    serverNowAnswers(allUploadedOverview)
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('radio', { name: /^Missing/ }))

    expect(screen.getByText('No providers are Missing.')).toBeInTheDocument()
    expect(shownProviders()).toEqual([])
  })
})
