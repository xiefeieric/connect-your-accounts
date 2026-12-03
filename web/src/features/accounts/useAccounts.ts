import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import {
  addProviders,
  getAccountsOverview,
  getAvailableProviders,
  removeProvider,
  submitAccounts,
  uploadStatement,
  type StatementUpload,
} from '../../api/accounts'
import type { Account, AccountsOverview, Provider, Submission } from '../../api/schemas'

// Both reads have a key that starts with 'accounts'. One call can then mark both as out of date.
const ACCOUNTS = ['accounts'] as const
const OVERVIEW = [...ACCOUNTS, 'overview'] as const
const AVAILABLE_PROVIDERS = [...ACCOUNTS, 'available-providers'] as const

// The submit has a key, so that the page can ask the query client about the last submit.
const SUBMIT = ['submit-accounts'] as const

export interface UploadStatementInput {
  providerId: string
  upload: StatementUpload
}

/** The client's accounts and the readiness, as the server computed them. */
export function useAccountsOverview(): UseQueryResult<AccountsOverview> {
  return useQuery({ queryKey: OVERVIEW, queryFn: getAccountsOverview })
}

/**
 * The known providers that the client has not added yet.
 *
 * `gcTime: 0` drops this list when the dialog closes, so the dialog always opens with a new read.
 * An old list could offer a provider that the client has just added.
 */
export function useAvailableProviders(): UseQueryResult<Provider[]> {
  return useQuery({ queryKey: AVAILABLE_PROVIDERS, queryFn: getAvailableProviders, gcTime: 0 })
}

/**
 * After every change the page reads its data again, whether the change worked or not. The server
 * computes each status and the readiness, so the page never patches its own copy.
 *
 * A mutation waits for this read: its `isPending` stays true until the read has ended, or until a
 * later change has replaced that read with a newer one. If the read fails, the old list stays on
 * the screen and the page says that it may be out of date.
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

export function useAddProviders(): UseMutationResult<Account[], Error, string[]> {
  return useMutation({
    mutationFn: addProviders,
    onSettled: useReadAccountsAgain(),
  })
}

export function useRemoveProvider(): UseMutationResult<void, Error, string> {
  return useMutation({
    mutationFn: removeProvider,
    onSettled: useReadAccountsAgain(),
  })
}

/**
 * The server decides whether the set is complete. When it rejects the submit, the read that
 * follows shows the client what the server saw.
 */
export function useSubmitAccounts(): UseMutationResult<Submission, Error, void> {
  return useMutation({
    mutationKey: SUBMIT,
    mutationFn: submitAccounts,
    onSettled: useReadAccountsAgain(),
  })
}

/**
 * Returns a function that says whether the last submit was rejected, at the moment of the call.
 *
 * `useSubmitAccounts().isError` is the value from one render. A handler that started before a
 * later render still holds the old value, so such a handler asks the query client here. The
 * client keeps the submits in the order in which they started.
 */
export function useWasLastSubmitRejected(): () => boolean {
  const queryClient = useQueryClient()
  return () => {
    const submits = queryClient.getMutationCache().findAll({ mutationKey: SUBMIT })
    return submits.at(-1)?.state.status === 'error'
  }
}
