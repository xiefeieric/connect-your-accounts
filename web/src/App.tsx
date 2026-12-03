import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AccountsPage } from './features/accounts/AccountsPage'

// One client for the whole app. It holds the cache of the server's answers.
// A failed read is tried once more (the default is three more times), so that the client sees
// "We could not load your providers" after about a second and not after about seven.
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AccountsPage />
    </QueryClientProvider>
  )
}
