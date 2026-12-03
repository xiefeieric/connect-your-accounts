import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import {
  getAccountsOverview,
  removeProvider,
  uploadStatement,
  type StatementUpload,
} from '../../api/accounts'
import type { Account, AccountsOverview } from '../../api/schemas'

const ACCOUNTS = ['accounts'] as const

export interface UploadStatementInput {
  providerId: string
  upload: StatementUpload
}

/** The client's accounts and the readiness, as the server computed them. */
export function useAccountsOverview(): UseQueryResult<AccountsOverview> {
  return useQuery({ queryKey: ACCOUNTS, queryFn: getAccountsOverview })
}

/**
 * After every change the page reads the accounts again, whether the change worked or not. The
 * server computes each status and the readiness, so the page never patches its own copy.
 *
 * A mutation waits for this read. Its `isPending` stays true until the list on the screen is new.
 */
function useReadAccountsAgain(): () => Promise<void> {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ACCOUNTS })
}

export function useUploadStatement(): UseMutationResult<Account, Error, UploadStatementInput> {
  return useMutation({
    mutationFn: ({ providerId, upload }: UploadStatementInput) =>
      uploadStatement(providerId, upload),
    onSettled: useReadAccountsAgain(),
  })
}

export function useRemoveProvider(): UseMutationResult<void, Error, string> {
  return useMutation({
    mutationFn: removeProvider,
    onSettled: useReadAccountsAgain(),
  })
}
