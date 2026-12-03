import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AccountsPage } from './features/accounts/AccountsPage'

// One client for the whole app. It holds the cache of the server's answers.
const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AccountsPage />
    </QueryClientProvider>
  )
}
