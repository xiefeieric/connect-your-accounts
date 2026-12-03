import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { messageFor } from '../../api/client'
import type { AccountsOverview } from '../../api/schemas'
import { AccountList } from './AccountList'
import styles from './accounts.module.css'
import { AddProvidersDialog } from './AddProvidersDialog'
import type { StatusFilterValue } from './filter'
import { ReadinessSummary } from './ReadinessSummary'
import { StatusFilter } from './StatusFilter'
import { SubmitBar } from './SubmitBar'
import { SubmittedMessage } from './SubmittedMessage'
import { useAccountsOverview, useSubmitAccounts } from './useAccounts'

const SKELETON_ROWS = [1, 2, 3, 4]

/** The screen. */
export function AccountsPage() {
  const overview = useAccountsOverview()

  return (
    <main className={styles.page}>
      <header>
        <h1 className={styles.title}>Connect your accounts</h1>
        <p className={styles.lead}>
          We need a recent statement from every provider you hold money with. A statement counts
          for 3 months from its date.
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
            <TryAgainButton onClick={() => overview.refetch()} />
          </div>
        )}
        <Accounts overview={overview.data} />
      </>
    )
  }
  if (overview.isPending) {
    return (
      <>
        <p role="status" className={styles.hint}>
          Loading your providers…
        </p>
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

function TryAgainButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={styles.secondaryButton} onClick={onClick}>
      Try again
    </button>
  )
}

/**
 * The loaded screen. Its state is view state only: the filter, whether the dialog is open, and
 * the sentence about the last change. Everything else comes from the server's answer.
 *
 * After a submit the server's answer has `submittedAt`. The page then shows the confirmation and
 * no editing controls.
 */
function Accounts({ overview }: { overview: AccountsOverview }) {
  const [filter, setFilter] = useState<StatusFilterValue>('ALL')
  const [isAddDialogOpen, setAddDialogOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const submission = useSubmitAccounts()
  const { accounts, readiness, submittedAt } = overview
  const canEdit = submittedAt === null

  function handleChanged(message: string): void {
    setNotice(message)
    submission.reset() // A rejected submit described the accounts before this change.
  }

  return (
    <>
      <ReadinessSummary accounts={accounts} readiness={readiness} />
      {submittedAt !== null && <SubmittedMessage submittedAt={submittedAt} />}
      <div className={styles.toolbar}>
        <StatusFilter accounts={accounts} value={filter} onChange={setFilter} />
        {canEdit && (
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => setAddDialogOpen(true)}
          >
            Add providers
          </button>
        )}
      </div>
      {/* In the page from the start, also while it is empty. A screen reader announces a change
          of its text only when the element was already there. */}
      {canEdit && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      <AccountList
        accounts={accounts}
        filter={filter}
        canEdit={canEdit}
        onChanged={handleChanged}
      />
      {canEdit && (
        <SubmitBar
          readiness={readiness}
          isSubmitting={submission.isPending}
          failure={submission.error}
          onSubmit={() => submission.mutate()}
        />
      )}
      {isAddDialogOpen && (
        <AddProvidersDialog onAdded={handleChanged} onClose={() => setAddDialogOpen(false)} />
      )}
    </>
  )
}
