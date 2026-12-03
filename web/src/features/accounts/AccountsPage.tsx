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
import { useAccountsOverview } from './useAccounts'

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
  // The last good answer stays on the screen, even when a later read fails.
  if (overview.data !== undefined) {
    return <Accounts overview={overview.data} />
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
      <button type="button" className={styles.secondaryButton} onClick={() => overview.refetch()}>
        Try again
      </button>
    </div>
  )
}

/**
 * The loaded screen. Its state is view state only: the filter, whether the dialog is open, and
 * the sentence about the last change. Everything else comes from the server's answer.
 */
function Accounts({ overview }: { overview: AccountsOverview }) {
  const [filter, setFilter] = useState<StatusFilterValue>('ALL')
  const [isAddDialogOpen, setAddDialogOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const { accounts, readiness } = overview

  return (
    <>
      <ReadinessSummary accounts={accounts} readiness={readiness} />
      <div className={styles.toolbar}>
        <StatusFilter accounts={accounts} value={filter} onChange={setFilter} />
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => setAddDialogOpen(true)}
        >
          Add providers
        </button>
      </div>
      {/* Always in the page, also when it is empty: a screen reader announces a change of its text. */}
      <p role="status" className={styles.notice}>
        {notice}
      </p>
      <AccountList accounts={accounts} filter={filter} onChanged={setNotice} />
      <SubmitBar readiness={readiness} />
      {isAddDialogOpen && (
        <AddProvidersDialog onAdded={setNotice} onClose={() => setAddDialogOpen(false)} />
      )}
    </>
  )
}
