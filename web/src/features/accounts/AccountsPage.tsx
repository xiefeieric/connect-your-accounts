import type { UseQueryResult } from '@tanstack/react-query'
import { messageFor } from '../../api/failures'
import type { AccountsOverview } from '../../api/schemas'
import styles from './accounts.module.css'
import { ProviderSection } from './ProviderSection'
import { ReadinessSummary } from './ReadinessSummary'
import { SubmitBar } from './SubmitBar'
import { SubmittedMessage } from './SubmittedMessage'
import { useAccountsOverview, useSubmitAccounts, useWasLastSubmitRejected } from './useAccounts'

const SKELETON_ROWS = [1, 2, 3, 4]

/** The screen. */
export function AccountsPage() {
  const overview = useAccountsOverview()

  return (
    <main className={styles.page}>
      <header>
        <h1 className={styles.title}>Connect your accounts</h1>
        <p className={styles.lead}>
          We need a recent statement from every provider you hold money with. A statement counts for
          3 months from its date.
        </p>
      </header>
      <PageBody overview={overview} />
    </main>
  )
}

/** Decides between loading, failed and loaded. */
function PageBody({ overview }: { overview: UseQueryResult<AccountsOverview> }) {
  // The last good answer stays on the screen when a later read fails, with a warning above it.
  if (overview.data !== undefined) {
    return (
      <>
        {overview.isError && (
          <div role="alert" className={styles.failure}>
            <p>This list may be out of date. {messageFor(overview.error)}</p>
            <TryAgainButton isChecking={overview.isFetching} onClick={() => overview.refetch()} />
          </div>
        )}
        <Accounts overview={overview.data} />
      </>
    )
  }
  if (overview.isPending) {
    return (
      <>
        {/* Plain text. A screen reader reads a new page from the top, and reaches this line. */}
        <p className={styles.hint}>Loading your providers…</p>
        <ul className={styles.list} aria-hidden="true">
          {SKELETON_ROWS.map((row) => (
            <li key={row} className={styles.skeletonRow} />
          ))}
        </ul>
      </>
    )
  }
  return (
    <div role="alert" className={styles.failure}>
      <p>We could not load your providers. {messageFor(overview.error)}</p>
      <TryAgainButton onClick={() => overview.refetch()} />
    </div>
  )
}

interface TryAgainButtonProps {
  /** True while the read runs: the button then says so, and a click does nothing. */
  isChecking?: boolean
  onClick: () => void
}

/**
 * While the read runs, the button is switched off with `aria-disabled`, not `disabled`: it has the
 * keyboard focus, and a disabled button loses it.
 */
function TryAgainButton({ isChecking = false, onClick }: TryAgainButtonProps) {
  return (
    <button
      type="button"
      className={styles.secondaryButton}
      aria-disabled={isChecking}
      onClick={isChecking ? undefined : onClick}
    >
      {isChecking ? 'Checking…' : 'Try again'}
    </button>
  )
}

/** The loaded screen. Everything it shows comes from the server's answers. */
function Accounts({ overview }: { overview: AccountsOverview }) {
  const submission = useSubmitAccounts()
  const wasLastSubmitRejected = useWasLastSubmitRejected()
  const { accounts, readiness } = overview
  // The answer to the submit counts as well as the answer to the read. The read after a submit
  // can fail, and the client must still see that the statements were received.
  const submittedAt = overview.submittedAt ?? submission.data?.submittedAt ?? null
  const canEdit = submittedAt === null

  function forgetRejectedSubmit(): void {
    // A rejected submit described the accounts before the change, so its message goes. A submit
    // that is in flight or that worked stays. `submission.isError` cannot answer that here: an
    // upload that started before the submit calls the copy of this function from an earlier
    // render.
    if (wasLastSubmitRejected()) {
      submission.reset()
    }
  }

  return (
    <>
      <ReadinessSummary accounts={accounts} readiness={readiness} />
      {submittedAt !== null && (
        <SubmittedMessage submittedAt={submittedAt} isNew={!submission.isIdle} />
      )}
      <ProviderSection
        accounts={accounts}
        canEdit={canEdit}
        isLocked={submission.isPending}
        onChanged={forgetRejectedSubmit}
      />
      {canEdit && (
        <SubmitBar
          readiness={readiness}
          isSubmitting={submission.isPending}
          failure={submission.error}
          onSubmit={() => submission.mutate()}
        />
      )}
    </>
  )
}
