import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { getAccountsOverview } from '../../api/accounts'
import type { AccountsOverview } from '../../api/schemas'

const ACCOUNTS = ['accounts'] as const

/** The client's accounts and the readiness, as the server computed them. */
export function useAccountsOverview(): UseQueryResult<AccountsOverview> {
  return useQuery({ queryKey: ACCOUNTS, queryFn: getAccountsOverview })
}
