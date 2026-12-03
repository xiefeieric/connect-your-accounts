import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { AccountsOverview } from '../api/schemas'
import { availableProviders, knownProviders, startingOverview } from './fixtures'

let overview: AccountsOverview = startingOverview

/** Sets what `GET /api/accounts` answers from now on, as if the data on the server had changed. */
export function serverNowAnswers(next: AccountsOverview): void {
  overview = next
}

/**
 * A stand-in for the server. It answers the two reads. A test adds a handler with `server.use`
 * for each change it makes, so every test shows the request and the answer it relies on.
 */
export const server = setupServer(
  http.get('/api/accounts', () => HttpResponse.json(overview)),
  http.get('/api/providers', ({ request }) => {
    const onlyAvailable = new URL(request.url).searchParams.get('available') === 'true'
    if (!onlyAvailable) {
      return HttpResponse.json(knownProviders)
    }
    // Like the real server: a provider that is among the accounts is not available.
    const addedIds = overview.accounts.map((account) => account.providerId)
    return HttpResponse.json(
      availableProviders.filter((provider) => !addedIds.includes(provider.id)),
    )
  }),
)

export function resetServer(): void {
  server.resetHandlers()
  overview = startingOverview
}

/** An error answer in the format the server uses (RFC 9457). */
export function problem(status: number, detail: string, extra: Record<string, unknown> = {}) {
  return HttpResponse.json(
    { status, title: 'Error', detail, ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

export interface HeldAnswer {
  /** A handler waits for this before it answers. */
  isAllowed: Promise<void>
  /** Lets the handler answer. */
  allow: () => void
}

/** For a test that must do something while a request is in flight. */
export function heldAnswer(): HeldAnswer {
  let allow = (): void => {}
  const isAllowed = new Promise<void>((resolve) => {
    allow = resolve
  })
  return { isAllowed, allow }
}
