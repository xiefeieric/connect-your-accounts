import { screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  barclays,
  fidelity,
  hsbcOutdated,
  hsbcUploaded,
  overviewOf,
  vanguardOutdated,
} from '../../test/fixtures'
import { notice, pageHasLoaded, row, shownProviders } from '../../test/page'
import { renderWithQueryClient } from '../../test/render'
import { heldAnswer, problem, server, serverNowAnswers } from '../../test/server'
import { AccountsPage } from './AccountsPage'

const afterHsbcUpload = overviewOf([barclays, hsbcUploaded, vanguardOutdated, fidelity])
const afterOldHsbcUpload = overviewOf([barclays, hsbcOutdated, vanguardOutdated, fidelity])
const afterHsbcRemoval = overviewOf([barclays, vanguardOutdated, fidelity])

/** The server accepts the upload for HSBC, and from then on lists HSBC as Uploaded. */
function serverAcceptsTheHsbcUpload(onRequest: (body: unknown) => void = () => {}): void {
  server.use(
    http.put('/api/accounts/hsbc/statement', async ({ request }) => {
      onRequest(await request.json())
      serverNowAnswers(afterHsbcUpload)
      return HttpResponse.json(hsbcUploaded)
    }),
  )
}

async function fillInTheHsbcStatement(
  user: UserEvent,
  fileName = 'hsbc_november.pdf',
  statementDate = '2026-11-28',
): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Upload statement for HSBC' }))
  await user.type(within(row('HSBC')).getByLabelText('File name'), fileName)
  await user.type(within(row('HSBC')).getByLabelText('Statement date'), statementDate)
}

/** The server removes HSBC, and then fails the read that follows. */
function serverRemovesHsbcAndFailsTheNextRead(): void {
  server.use(
    http.delete('/api/accounts/hsbc', () => {
      serverNowAnswers(afterHsbcRemoval)
      server.use(
        http.get(
          '/api/accounts',
          () => problem(500, 'Something went wrong on our side. Please try again.'),
          {
            once: true,
          },
        ),
      )
      return new HttpResponse(null, { status: 204 })
    }),
  )
}

describe('uploading a statement', () => {
  it('sends the file name and the date, then shows the provider as Uploaded and says so', async () => {
    let sentBody: unknown
    serverAcceptsTheHsbcUpload((body) => {
      sentBody = body
    })
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))

    expect(await screen.findByText('Statement uploaded for HSBC.')).toBe(notice())
    expect(sentBody).toEqual({ fileName: 'hsbc_november.pdf', statementDate: '2026-11-28' })
    expect(within(row('HSBC')).getByText('Uploaded')).toBeInTheDocument()
    expect(within(row('HSBC')).getByText('hsbc_november.pdf')).toBeInTheDocument()
    expect(screen.getByText('3 of 4 ready')).toBeInTheDocument()
    expect(within(row('HSBC')).queryByLabelText('File name')).not.toBeInTheDocument()
    // The form has gone. Focus is on the button that opened it, which now offers Replace.
    expect(screen.getByRole('button', { name: 'Replace statement for HSBC' })).toHaveFocus()
  })

  it('shows that the upload is in progress', async () => {
    server.use(http.put('/api/accounts/hsbc/statement', () => delay('infinite')))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))

    expect(await within(row('HSBC')).findByRole('button', { name: 'Uploading…' })).toBeDisabled()
  })

  it('shows the reason when the server rejects the statement, and keeps what the client typed', async () => {
    server.use(
      http.put('/api/accounts/hsbc/statement', () =>
        problem(400, 'The statement date cannot be in the future.'),
      ),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))

    expect(await within(row('HSBC')).findByRole('alert')).toHaveTextContent(
      'The statement was not uploaded. The statement date cannot be in the future.',
    )
    expect(within(row('HSBC')).getByLabelText('File name')).toHaveValue('hsbc_november.pdf')
    expect(within(row('HSBC')).getByText('Missing')).toBeInTheDocument()
  })

  it('says that the upload succeeded even when the provider then leaves the filtered list', async () => {
    serverAcceptsTheHsbcUpload()
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await user.click(screen.getByRole('radio', { name: /^Missing/ }))

    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))

    expect(await screen.findByText('Statement uploaded for HSBC.')).toBe(notice())
    expect(screen.getByText('No providers are Missing.')).toBeInTheDocument()
    // The row has gone with every control in it. Focus is on the sentence that says why.
    await waitFor(() => expect(notice()).toHaveFocus())
  })

  it('keeps the form open while the upload is in progress, so a failure is still shown', async () => {
    const answer = heldAnswer()
    server.use(
      http.put('/api/accounts/hsbc/statement', async () => {
        await answer.isAllowed
        return problem(400, 'The statement date cannot be in the future.')
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))
    await within(row('HSBC')).findByRole('button', { name: 'Uploading…' })

    // The button that opened the form would close it. It does nothing while the request runs.
    await user.click(screen.getByRole('button', { name: 'Upload statement for HSBC' }))
    expect(within(row('HSBC')).getByLabelText('File name')).toBeInTheDocument()
    answer.allow()

    expect(await within(row('HSBC')).findByRole('alert')).toHaveTextContent(
      'The statement was not uploaded. The statement date cannot be in the future.',
    )
  })

  it('does not say that the upload failed when it got no answer', async () => {
    server.use(http.put('/api/accounts/hsbc/statement', () => HttpResponse.error()))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))

    expect(await within(row('HSBC')).findByRole('alert')).toHaveTextContent(
      'We could not confirm that the statement was uploaded. We could not reach the server.',
    )
  })

  it('shows the statement when the server stored it but the answer was lost', async () => {
    server.use(
      http.put('/api/accounts/hsbc/statement', () => {
        serverNowAnswers(afterHsbcUpload)
        return HttpResponse.error()
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))

    // The page reads the accounts again after a failure too, so it shows what the server holds.
    expect(await within(row('HSBC')).findByText('Uploaded')).toBeInTheDocument()
    expect(screen.getByText('3 of 4 ready')).toBeInTheDocument()
  })

  it('does not call the upload a success when the statement is too old to count', async () => {
    server.use(
      http.put('/api/accounts/hsbc/statement', () => {
        serverNowAnswers(afterOldHsbcUpload)
        return HttpResponse.json(hsbcOutdated)
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await fillInTheHsbcStatement(user, 'hsbc_january.pdf', '2026-01-05')
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))

    expect(
      await screen.findByText(
        'Statement saved for HSBC, but it is too old to count. HSBC is Outdated.',
      ),
    ).toBe(notice())
    expect(within(row('HSBC')).getByText('Outdated')).toBeInTheDocument()
    expect(screen.getByText('2 of 4 ready')).toBeInTheDocument()
  })

  it('leaves the focus alone when the client moved to another form while the upload ran', async () => {
    const answer = heldAnswer()
    server.use(
      http.put('/api/accounts/hsbc/statement', async () => {
        await answer.isAllowed
        serverNowAnswers(afterHsbcUpload)
        return HttpResponse.json(hsbcUploaded)
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Upload' }))
    await within(row('HSBC')).findByRole('button', { name: 'Uploading…' })

    // The client goes on to the next provider while the request runs.
    await user.click(screen.getByRole('button', { name: 'Replace statement for Barclays' }))
    const barclaysFileName = within(row('Barclays')).getByLabelText('File name')
    await user.click(barclaysFileName)
    answer.allow()

    await screen.findByText('Statement uploaded for HSBC.')
    expect(barclaysFileName).toHaveFocus()
  })

  it('offers Upload for a provider without a statement, and Replace for a provider with one', async () => {
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    expect(screen.getByRole('button', { name: 'Upload statement for HSBC' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Replace statement for Vanguard' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Replace statement for Barclays' }),
    ).toBeInTheDocument()
  })

  it('closes the form without a change when the client cancels', async () => {
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await fillInTheHsbcStatement(user)
    await user.click(within(row('HSBC')).getByRole('button', { name: 'Cancel' }))

    expect(within(row('HSBC')).queryByLabelText('File name')).not.toBeInTheDocument()
    expect(within(row('HSBC')).getByText('Missing')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upload statement for HSBC' })).toHaveFocus()
  })
})

describe('removing a provider', () => {
  it('removes the provider from the list and says so', async () => {
    server.use(
      http.delete('/api/accounts/hsbc', () => {
        serverNowAnswers(afterHsbcRemoval)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    expect(await screen.findByText('HSBC removed.')).toBe(notice())
    expect(shownProviders()).toEqual(['Barclays', 'Vanguard', 'Fidelity'])
    expect(screen.getByText('2 of 3 ready')).toBeInTheDocument()
    // The row and its buttons have gone. Focus is on the sentence that says so.
    expect(notice()).toHaveFocus()
  })

  it('leaves the focus alone when the client moved on while the removal ran', async () => {
    const answer = heldAnswer()
    server.use(
      http.delete('/api/accounts/hsbc', async () => {
        await answer.isAllowed
        serverNowAnswers(afterHsbcRemoval)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    await user.click(screen.getByRole('button', { name: 'Replace statement for Barclays' }))
    const fileName = within(row('Barclays')).getByLabelText('File name')
    expect(fileName).toHaveFocus()
    answer.allow()

    expect(await screen.findByText('HSBC removed.')).toBe(notice())
    expect(fileName).toHaveFocus()
  })

  it('shows that the removal is in progress', async () => {
    server.use(http.delete('/api/accounts/hsbc', () => delay('infinite')))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    const button = await within(row('HSBC')).findByRole('button', { name: 'Removing HSBC…' })
    expect(button).toBeDisabled()
    expect(button).toHaveTextContent('Removing…')
  })

  it('says that the list may be out of date when the read after a change fails', async () => {
    serverRemovesHsbcAndFailsTheNextRead()
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This list may be out of date.')
    expect(shownProviders()).toContain('HSBC')

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() => expect(shownProviders()).toEqual(['Barclays', 'Vanguard', 'Fidelity']))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says that it is checking after "Try again", and does not start a second read', async () => {
    serverRemovesHsbcAndFailsTheNextRead()
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()
    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This list may be out of date.')
    const answer = heldAnswer()
    let reads = 0
    server.use(
      http.get('/api/accounts', async () => {
        reads += 1
        await answer.isAllowed
        return HttpResponse.json(afterHsbcRemoval)
      }),
    )

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    // `aria-disabled`, and not `disabled`: in a browser a disabled button loses the keyboard focus.
    // jsdom leaves the focus on a disabled button too, so only the attribute is checked here.
    const checking = await screen.findByRole('button', { name: 'Checking…' })
    expect(checking).toHaveAttribute('aria-disabled', 'true')
    await user.click(checking)
    answer.allow()

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(shownProviders()).toEqual(['Barclays', 'Vanguard', 'Fidelity'])
    expect(reads).toBe(1)
  })

  it('says that the provider was not removed when the server refuses', async () => {
    server.use(http.delete('/api/accounts/hsbc', () => problem(404, 'HSBC is not in your list.')))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    expect(await within(row('HSBC')).findByRole('alert')).toHaveTextContent(
      'HSBC was not removed. HSBC is not in your list.',
    )
  })

  it('does not say that the removal failed when it got no answer', async () => {
    server.use(http.delete('/api/accounts/hsbc', () => HttpResponse.error()))
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    expect(await within(row('HSBC')).findByRole('alert')).toHaveTextContent(
      'We could not confirm that HSBC was removed. We could not reach the server.',
    )
    expect(shownProviders()).toContain('HSBC')
  })

  it('takes the provider out of the list when the server removed it but the answer was lost', async () => {
    server.use(
      http.delete('/api/accounts/hsbc', () => {
        serverNowAnswers(afterHsbcRemoval)
        return HttpResponse.error()
      }),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    await waitFor(() => expect(shownProviders()).toEqual(['Barclays', 'Vanguard', 'Fidelity']))
    expect(screen.getByText('2 of 3 ready')).toBeInTheDocument()
  })

  it('keeps the provider and shows the reason when the removal fails', async () => {
    server.use(
      http.delete('/api/accounts/hsbc', () =>
        problem(500, 'Something went wrong on our side. Please try again.'),
      ),
    )
    const user = userEvent.setup()
    renderWithQueryClient(<AccountsPage />)
    await pageHasLoaded()

    await user.click(screen.getByRole('button', { name: 'Remove HSBC' }))

    expect(await within(row('HSBC')).findByRole('alert')).toHaveTextContent(
      'We could not confirm that HSBC was removed. Something went wrong on our side. Please try again.',
    )
    expect(shownProviders()).toContain('HSBC')
  })
})
