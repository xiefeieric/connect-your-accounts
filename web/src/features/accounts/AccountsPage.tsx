import { useState } from 'react'
import { messageFor } from '../../api/client'
import type { AccountsOverview } from '../../api/schemas'
import { AccountRow } from './AccountRow'
import styles from './accounts.module.css'
import { filterLabel, matchesFilter, type StatusFilterValue } from './filter'
import { ReadinessSummary } from './ReadinessSummary'
import { StatusFilter } from './StatusFilter'
import { SubmitBar } from './SubmitBar'
import { useAccountsOverview } from './useAccounts'

const SKELETON_ROWS = [1, 2, 3, 4]

/** The screen. This component decides between loading, failed and loaded. */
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

function PageBody({ overview }: { overview: ReturnType<typeof useAccountsOverview> }) {
  // The last good answer stays on the screen, even when a later refresh fails.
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

/** The loaded screen. The filter is view state; everything else comes from the server. */
function Accounts({ overview }: { overview: AccountsOverview }) {
  const [filter, setFilter] = useState<StatusFilterValue>('ALL')
  const [notice, setNotice] = useState('')
  const { accounts, readiness } = overview
  const visibleAccounts = accounts.filter((account) => matchesFilter(account, filter))

  return (
    <>
      <ReadinessSummary accounts={accounts} readiness={readiness} />
      <div className={styles.toolbar}>
        <StatusFilter accounts={accounts} value={filter} onChange={setFilter} />
      </div>
      {/* Always in the page, also when it is empty: a screen reader announces a change of its text. */}
      <p role="status" className={styles.notice}>
        {notice}
      </p>
      {accounts.length === 0 && (
        <p className={styles.emptyList}>You have not added any providers yet.</p>
      )}
      {accounts.length > 0 && visibleAccounts.length === 0 && (
        <p className={styles.emptyList}>No providers are {filterLabel(filter)}.</p>
      )}
      {visibleAccounts.length > 0 && (
        <ul className={styles.list} aria-label="Your providers">
          {visibleAccounts.map((account) => (
            <AccountRow key={account.providerId} account={account} onChanged={setNotice} />
          ))}
        </ul>
      )}
      <SubmitBar readiness={readiness} />
    </>
  )
}
