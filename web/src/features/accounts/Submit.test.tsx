import { onlineManager } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import {
  allUploadedOverview,
  barclays,
  fidelity,
  hsbcUploaded,
  overviewOf,
  vanguardOutdated,
  vanguardUploaded,
} from '../../test/fixtures'
import { pageHasLoaded, row, submitButton } from '../../test/page'
import { renderWithQueryClient } from '../../test/render'
import { heldAnswer, problem, server, serverNowAnswers } from '../../test/server'
import { AccountsPage } from './AccountsPage'

afterEach(() => onlineManager.setOnline(true))

const SUBMITTED_AT = '2026-12-03T10:00:00Z'
const submittedOverview = overviewOf(allUploadedOverview.accounts, SUBMITTED_AT)
const vanguardBecameOutdated = overviewOf([barclays, hsbcUploaded, vanguardOutdated, fidelity])

function serverAcceptsTheSubmit(): void {
  server.use(
    http.post('/api/submission', () => {
      serverNowAnswers(submittedOverview)
      return HttpResponse.json({ submittedAt: SUBMITTED_AT }, { status: 201 })
    }),
  )
}

/**
 * The page shows every provider as Uploaded, so Submit is enabled. The server knows better:
 * the Vanguard statement has become Outdated since the page loaded.
 */
async function submitAndGetRejected(user: UserEvent): Promise<HTMLElement> {
  serverNowAnswers(allUploadedOverview)
  server.use(
    http.post('/api/submission', () => {
      serverNowAnswers(vanguardBecameOutdated)
      return problem(422, 'You cannot submit yet: 1 provider still needs a recent statement.', {
        blocking: [{ providerId: 'vanguard', providerName: 'Vanguard', status: 'OUTDATED' }],
      })
    }),
  )
  renderWithQueryClient(<AccountsPage />)
  await pageHasLoaded()
  await user.click(submitButton())
  return screen.findByRole('alert')
}

async function startToReplaceTheVanguardStatement(user: UserEvent): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Replace statement for Vanguard' }))
  await user.type(within(row('Vanguard')).getByLabelText('File name'), 'vanguard_november.pdf')
  await user.type(within(row('Vanguard')).getByLabelText('Statement date'), '2026-11-30')
  await user.click(within(row('Vanguard')).getByRole('button', { name: 'Upload' }))
}

function serverFailsTheSubmit(): void {
  server.use(
    http.post('/api/submission', () =>
      problem(500, 'Something went wrong on our side. Please try again.'),
    ),
  )
}

function expectNoEditingControls(): void {
  expect(screen.queryByRole('button', { name: 'Submit statements' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Add providers' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Remove HSBC' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /statement for HSBC/ })).not.toBeInTheDocument()
}

describe('submitting', () => {
  it('submits a complete set, then confirms it and hides the editing controls', async () => {
    serverNowAnswers(allUploadedOverview)
    serverAcceptsTheSubmit()
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(submitButton())

    const confirmation = await screen.findByRole('heading', { name: 'Statements submitted' })
    expect(screen.getByText(/3 Dec 2026, 10:00 \(UK time\)/)).toBeInTheDocument()
    expect(row('HSBC')).toBeInTheDocument()
    expectNoEditingControls()
    // The Submit button has gone. Focus moves to the confirmation.
    await waitFor(() => expect(confirmation).toHaveFocus())
  })

  it('confirms a submit that worked even when the read after it fails', async () => {
    serverNowAnswers(allUploadedOverview)
    server.use(
      http.post('/api/submission', () => {
        server.use(http.get('/api/accounts', () => problem(503, 'The service is restarting.')))
        return HttpResponse.json({ submittedAt: SUBMITTED_AT }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(submitButton())

    expect(await screen.findByRole('heading', { name: 'Statements submitted' })).toBeInTheDocument()
    expect(screen.getByText(/3 Dec 2026, 10:00 \(UK time\)/)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This list may be out of date. The service is restarting.',
    )
    expectNoEditingControls()
  })

  it('shows a set that was submitted earlier as submitted', async () => {
    serverNowAnswers(submittedOverview)
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    const confirmation = screen.getByRole('heading', { name: 'Statements submitted' })
    expectNoEditingControls()
    // A client who comes back later keeps their place: focus is not moved.
    expect(confirmation).not.toHaveFocus()
  })

  it('shows that the submit is in progress', async () => {
    serverNowAnswers(allUploadedOverview)
    server.use(http.post('/api/submission', () => delay('infinite')))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(submitButton())

    expect(await screen.findByRole('button', { name: 'Submitting…' })).toBeDisabled()
  })

  it('takes no other change while the submit is in progress', async () => {
    serverNowAnswers(allUploadedOverview)
    server.use(http.post('/api/submission', () => delay('infinite')))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    const list = screen.getByRole('list', { name: 'Your providers' })
    const addProviders = screen.getByRole('button', { name: 'Add providers' })
    expect(list.closest('[inert]')).toBeNull()

    await user.click(submitButton())
    await screen.findByRole('button', { name: 'Submitting…' })

    // jsdom does not apply `inert`. In a browser, nothing inside such an element takes input.
    expect(list.closest('[inert]')).not.toBeNull()
    expect(addProviders.closest('[inert]')).not.toBeNull()
  })

  it('keeps a submit in progress when an earlier change finishes during it', async () => {
    serverNowAnswers(allUploadedOverview)
    const uploadAnswer = heldAnswer()
    server.use(
      http.put('/api/accounts/vanguard/statement', async () => {
        await uploadAnswer.isAllowed
        return HttpResponse.json(vanguardUploaded)
      }),
      http.post('/api/submission', () => delay('infinite')),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await startToReplaceTheVanguardStatement(user)

    await user.click(submitButton())
    await screen.findByRole('button', { name: 'Submitting…' })
    uploadAnswer.allow()

    expect(await screen.findByText('Statement uploaded for Vanguard.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submitting…' })).toBeDisabled()
  })

  it('keeps the confirmation when an earlier change finishes after the submit and the reads fail', async () => {
    serverNowAnswers(allUploadedOverview)
    const uploadAnswer = heldAnswer()
    server.use(
      http.put('/api/accounts/vanguard/statement', async () => {
        await uploadAnswer.isAllowed
        server.use(
          http.get('/api/accounts', () => problem(503, 'The service is still restarting.')),
        )
        return HttpResponse.json(vanguardUploaded)
      }),
      http.post('/api/submission', () => {
        server.use(http.get('/api/accounts', () => problem(503, 'The service is restarting.')))
        return HttpResponse.json({ submittedAt: SUBMITTED_AT }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await startToReplaceTheVanguardStatement(user)
    await user.click(submitButton())
    await screen.findByRole('heading', { name: 'Statements submitted' })

    uploadAnswer.allow()
    // The read after the upload fails too. Its message shows that the upload has ended.
    await screen.findByText(/The service is still restarting/)

    expect(screen.getByRole('heading', { name: 'Statements submitted' })).toBeInTheDocument()
    expectNoEditingControls()
  })

  it('does not say that the submit failed when it got no answer', async () => {
    serverNowAnswers(allUploadedOverview)
    server.use(http.post('/api/submission', () => HttpResponse.error()))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    // The browser reports that it is offline. The request is sent all the same, and it fails.
    onlineManager.setOnline(false)

    await user.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not confirm that your statements were submitted. We could not reach the server.',
    )
    expect(submitButton()).toBeEnabled()
  })

  it('confirms a submit that got no answer when the server had received it', async () => {
    serverNowAnswers(allUploadedOverview)
    server.use(
      http.post('/api/submission', () => {
        serverNowAnswers(submittedOverview)
        return HttpResponse.error()
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(submitButton())

    const confirmation = await screen.findByRole('heading', { name: 'Statements submitted' })
    expectNoEditingControls()
    await waitFor(() => expect(confirmation).toHaveFocus())
  })

  it('names the providers that the server found when it rejects the submit, and refreshes the list', async () => {
    const alert = await submitAndGetRejected(userEvent.setup())

    expect(alert).toHaveTextContent(
      'Your statements were not submitted. You cannot submit yet: 1 provider still needs a recent statement.',
    )
    expect(within(alert).getByText('Vanguard is Outdated')).toBeInTheDocument()
    expect(within(row('Vanguard')).getByText('Outdated')).toBeInTheDocument()
    expect(screen.getByText('3 of 4 ready')).toBeInTheDocument()
    expect(submitButton()).toBeDisabled()
  })

  it('removes the rejection after the next change that the client makes', async () => {
    const user = userEvent.setup()
    await submitAndGetRejected(user)
    server.use(
      http.put('/api/accounts/vanguard/statement', () => {
        serverNowAnswers(allUploadedOverview)
        return HttpResponse.json(vanguardUploaded)
      }),
    )

    await startToReplaceTheVanguardStatement(user)

    expect(await screen.findByText('Statement uploaded for Vanguard.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(submitButton()).toBeEnabled()
  })

  // The next three tests are about a change whose handler was made in an earlier render. Such a
  // handler holds the state of the submit as it was then, so the page must ask for it anew.
  it('removes the rejection when a change that began before the submit finishes after it', async () => {
    serverNowAnswers(allUploadedOverview)
    const uploadAnswer = heldAnswer()
    server.use(
      http.put('/api/accounts/vanguard/statement', async () => {
        await uploadAnswer.isAllowed
        serverNowAnswers(allUploadedOverview)
        return HttpResponse.json(vanguardUploaded)
      }),
      http.post('/api/submission', () => {
        serverNowAnswers(vanguardBecameOutdated)
        return problem(422, 'You cannot submit yet: 1 provider still needs a recent statement.', {
          blocking: [{ providerId: 'vanguard', providerName: 'Vanguard', status: 'OUTDATED' }],
        })
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await startToReplaceTheVanguardStatement(user)
    await user.click(submitButton())
    await screen.findByText(/Your statements were not submitted/)

    uploadAnswer.allow()

    expect(await screen.findByText('Statement uploaded for Vanguard.')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText(/Your statements were not submitted/)).not.toBeInTheDocument(),
    )
  })

  it('keeps a second submit in progress when a change that began after a failed submit finishes during it', async () => {
    serverNowAnswers(allUploadedOverview)
    const uploadAnswer = heldAnswer()
    server.use(
      http.put('/api/accounts/vanguard/statement', async () => {
        await uploadAnswer.isAllowed
        return HttpResponse.json(vanguardUploaded)
      }),
    )
    serverFailsTheSubmit()
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await user.click(submitButton())
    await screen.findByText(/We could not confirm that your statements were submitted/)
    await startToReplaceTheVanguardStatement(user)
    server.use(http.post('/api/submission', () => delay('infinite')))
    await user.click(submitButton())
    await screen.findByRole('button', { name: 'Submitting…' })

    uploadAnswer.allow()

    expect(await screen.findByText('Statement uploaded for Vanguard.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submitting…' })).toBeDisabled()
  })

  it('keeps the confirmation of a second submit when a change finishes after it and the first submit had failed', async () => {
    serverNowAnswers(allUploadedOverview)
    const uploadAnswer = heldAnswer()
    server.use(
      http.put('/api/accounts/vanguard/statement', async () => {
        await uploadAnswer.isAllowed
        server.use(
          http.get('/api/accounts', () => problem(503, 'The service is still restarting.')),
        )
        return HttpResponse.json(vanguardUploaded)
      }),
    )
    serverFailsTheSubmit()
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await user.click(submitButton())
    await screen.findByText(/We could not confirm that your statements were submitted/)
    await startToReplaceTheVanguardStatement(user)
    server.use(
      http.post('/api/submission', () => {
        server.use(http.get('/api/accounts', () => problem(503, 'The service is restarting.')))
        return HttpResponse.json({ submittedAt: SUBMITTED_AT }, { status: 201 })
      }),
    )
    await user.click(submitButton())
    await screen.findByRole('heading', { name: 'Statements submitted' })

    uploadAnswer.allow()
    // The read after the upload fails too. Its message shows that the upload has ended.
    await screen.findByText(/The service is still restarting/)

    expect(screen.getByRole('heading', { name: 'Statements submitted' })).toBeInTheDocument()
    expectNoEditingControls()
  })

  it('lets the client try again when the submit fails for another reason', async () => {
    serverNowAnswers(allUploadedOverview)
    serverFailsTheSubmit()
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not confirm that your statements were submitted. Something went wrong on our side. Please try again.',
    )
    expect(submitButton()).toBeEnabled()

    serverAcceptsTheSubmit()
    await user.click(submitButton())

    expect(await screen.findByText('Statements submitted')).toBeInTheDocument()
  })
})
