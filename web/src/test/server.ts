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
    return HttpResponse.json(onlyAvailable ? availableProviders : knownProviders)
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
