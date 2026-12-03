import { useId } from 'react'
import type { Readiness } from '../../api/schemas'
import styles from './accounts.module.css'
import { STATUS_LABEL } from './format'

interface SubmitBarProps {
  readiness: Readiness
}

/** Submit, and next to it the reason when the client cannot submit yet. */
export function SubmitBar({ readiness }: SubmitBarProps) {
  const reasonId = useId()

  return (
    <footer className={styles.submitBar}>
      <div id={reasonId} className={styles.submitReason}>
        <SubmitReason readiness={readiness} />
      </div>
      <button
        type="button"
        className={styles.primaryButton}
        disabled={!readiness.canSubmit}
        aria-describedby={reasonId}
      >
        Submit statements
      </button>
    </footer>
  )
}

function SubmitReason({ readiness }: SubmitBarProps) {
  if (readiness.total === 0) {
    return <p>Add at least one provider before you submit.</p>
  }
  if (readiness.canSubmit) {
    return <p>Every provider has a recent statement. You can submit.</p>
  }
  return (
    <>
      <p>You cannot submit yet.</p>
      <ul className={styles.blockingList}>
        {readiness.blocking.map((blocker) => (
          <li key={blocker.providerId}>
            {blocker.providerName} is {STATUS_LABEL[blocker.status]}
          </li>
        ))}
      </ul>
    </>
  )
}
