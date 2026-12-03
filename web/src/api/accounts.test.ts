import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { hsbcUploaded, startingOverview } from '../test/fixtures'
import { problem, server } from '../test/server'
import { getAccountsOverview, submitAccounts, uploadStatement } from './accounts'
import { ApiError } from './client'
import { describeFailure } from './failures'

/** Runs the call and returns the error it throws. */
async function errorFrom(call: () => Promise<unknown>): Promise<unknown> {
  return call().then(
    () => {
      throw new Error('The call was expected to fail, but it succeeded')
    },
    (error: unknown) => error,
  )
}

afterEach(() => vi.restoreAllMocks())

describe('the API client', () => {
  it('returns the overview that the server sends', async () => {
    await expect(getAccountsOverview()).resolves.toEqual(startingOverview)
  })

  it('sends the file name and the statement date of an upload', async () => {
    let sentBody: unknown
    server.use(
      http.put('/api/accounts/hsbc/statement', async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(hsbcUploaded)
      }),
    )

    const account = await uploadStatement('hsbc', {
      fileName: 'hsbc_november.pdf',
      statementDate: '2026-11-28',
    })

    expect(sentBody).toEqual({ fileName: 'hsbc_november.pdf', statementDate: '2026-11-28' })
    expect(account).toEqual(hsbcUploaded)
  })

  it('turns a rejected submit into an error with the sentence and the blocking list from the server', async () => {
    const blocking = [{ providerId: 'hsbc', providerName: 'HSBC', status: 'MISSING' }]
    server.use(
      http.post('/api/submission', () =>
        problem(422, 'You cannot submit yet: 1 provider still needs a recent statement.', {
          blocking,
        }),
      ),
    )

    const error = await errorFrom(submitAccounts)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      message: 'You cannot submit yet: 1 provider still needs a recent statement.',
      blocking,
    })
  })

  it('gives a general message when the error body is not in the agreed format', async () => {
    server.use(
      http.get('/api/accounts', () => new HttpResponse('<h1>Bad Gateway</h1>', { status: 502 })),
    )

    const error = await errorFrom(getAccountsOverview)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, blocking: [] })
    expect((error as ApiError).message).not.toContain('Bad Gateway')
  })

  it('rejects a successful answer that does not have the agreed shape', async () => {
    server.use(http.get('/api/accounts', () => HttpResponse.json({ accounts: 'not a list' })))

    const error = await errorFrom(getAccountsOverview)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).message).toMatch(/does not understand/)
  })

  it('gives every request a time limit, and reports a request that ran out of time', async () => {
    const alreadyOutOfTime = AbortSignal.abort(new DOMException('timed out', 'TimeoutError'))
    const timeLimit = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(alreadyOutOfTime)

    const error = await errorFrom(getAccountsOverview)

    expect(timeLimit).toHaveBeenCalledExactlyOnceWith(10_000)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: null,
      message: 'The server took too long to answer. Please try again.',
    })
  })

  it('reports a request that ran out of time in a browser that names the error "AbortError"', async () => {
    // Safari ends the request with an `AbortError`. Only the signal says that the time limit
    // ended it.
    const alreadyOutOfTime = AbortSignal.abort(new DOMException('timed out', 'TimeoutError'))
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(alreadyOutOfTime)
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new DOMException('Fetch is aborted', 'AbortError'),
    )

    const error = await errorFrom(getAccountsOverview)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: null,
      message: 'The server took too long to answer. Please try again.',
    })
  })

  it('reports a request that never reached the server', async () => {
    server.use(http.get('/api/accounts', () => HttpResponse.error()))

    const error = await errorFrom(getAccountsOverview)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: null })
  })
})

describe('the sentence for a change that failed', () => {
  const leads = {
    rejected: 'The statement was not uploaded.',
    unconfirmed: 'We could not confirm that the statement was uploaded.',
  }

  it.each([400, 404, 409, 422])(
    'says that the change was not made when the request was refused with status %i',
    (status) => {
      const error = new ApiError('The statement date cannot be in the future.', status)

      expect(describeFailure(error, leads)).toBe(
        'The statement was not uploaded. The statement date cannot be in the future.',
      )
    },
  )

  // A gateway answers 502 or 504 when it lost the server, and the server may have made the change
  // by then. A 500 is the server's own failure, at a point that the page cannot know.
  it.each([500, 502, 503, 504])(
    'does not say that the change failed when the answer has status %i',
    (status) => {
      const error = new ApiError('Something went wrong on our side. Please try again.', status)

      expect(describeFailure(error, leads)).toMatch(/^We could not confirm/)
    },
  )

  it('does not say that the change failed when the request got no answer', () => {
    const error = new ApiError('The server took too long to answer. Please try again.', null)

    expect(describeFailure(error, leads)).toBe(
      'We could not confirm that the statement was uploaded. The server took too long to answer. Please try again.',
    )
  })

  it('does not say that the change failed when the server accepted it and the answer is unreadable', () => {
    const error = new ApiError('The server sent an answer that this page does not understand.', 200)

    expect(describeFailure(error, leads)).toMatch(/^We could not confirm/)
  })

  it('does not say that the change failed for an error that did not come from a request', () => {
    expect(describeFailure(new TypeError('a defect in the page'), leads)).toBe(
      'We could not confirm that the statement was uploaded. Something went wrong on our side. Please try again.',
    )
  })
})
