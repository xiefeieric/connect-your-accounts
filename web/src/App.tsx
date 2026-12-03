import { QueryClientProvider } from '@tanstack/react-query'
import { AccountsPage } from './features/accounts/AccountsPage'
import { createQueryClient } from './queryClient'

// One client for the whole app.
const queryClient = createQueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AccountsPage />
    </QueryClientProvider>
  )
}
