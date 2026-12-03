import type { Account, Readiness, StatementStatus } from '../../api/schemas'
import styles from './accounts.module.css'

interface ReadinessSummaryProps {
  accounts: Account[]
  readiness: Readiness
}

const MARK_STYLE: Record<StatementStatus, string> = {
  MISSING: styles.markMissing,
  UPLOADED: styles.markUploaded,
  OUTDATED: styles.markOutdated,
}

/** Answers "am I ready to submit?": one mark per provider, and the count in words. */
export function ReadinessSummary({ accounts, readiness }: ReadinessSummaryProps) {
  return (
    <section className={styles.readiness} aria-label="Readiness">
      {/* The marks repeat what the sentence below says, so a screen reader skips them. */}
      <div className={styles.tally} aria-hidden="true">
        {accounts.map((account) => (
          <span
            key={account.providerId}
            className={`${styles.mark} ${MARK_STYLE[account.status]}`}
          />
        ))}
      </div>
      <p className={styles.readyCount}>
        {readiness.ready} of {readiness.total} ready
      </p>
      <p className={styles.hint}>{hintFor(readiness)}</p>
    </section>
  )
}

function hintFor(readiness: Readiness): string {
  if (readiness.total === 0) {
    return 'Add the providers you hold money with.'
  }
  if (readiness.canSubmit) {
    return 'Every provider has a recent statement.'
  }
  const stillNeeded = readiness.blocking.length
  return stillNeeded === 1
    ? '1 provider still needs a recent statement.'
    : `${stillNeeded} providers still need a recent statement.`
}
