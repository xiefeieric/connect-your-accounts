import { QueryClient } from '@tanstack/react-query'

/**
 * The client holds the cache of the server's answers. The app and the tests both make theirs here,
 * so the tests run with the app's settings, except for the number of retries.
 *
 * `readRetries` is how many more times a failed read is tried. The app uses 1 (the library's
 * default is 3), so the client sees "We could not load your providers" after about a second. The
 * tests pass 0, so a failure shows at once. No test covers the retry itself.
 *
 * `networkMode: 'always'` sends a request also when the browser reports that it is offline. The
 * request then fails at once and the page says so. With the library's default the request would
 * wait for the connection without a word, and the page would show "Loading…" or "Submitting…"
 * for as long as that takes.
 */
export function createQueryClient(readRetries = 1): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: readRetries, networkMode: 'always' },
      mutations: { networkMode: 'always' },
    },
  })
}
