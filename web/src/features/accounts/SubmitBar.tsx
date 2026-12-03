import { useId } from 'react'
import { blockingFor, describeFailure, type FailureLeads } from '../../api/failures'
import type { Blocker, Readiness } from '../../api/schemas'
import styles from './accounts.module.css'
import { STATUS_LABEL } from './format'

const SUBMIT_FAILURE: FailureLeads = {
  rejected: 'Your statements were not submitted.',
  unconfirmed: 'We could not confirm that your statements were submitted.',
}

interface SubmitBarProps {
  readiness: Readiness
  isSubmitting: boolean
  /** The reason the last submit failed, or `null`. */
  failure: Error | null
  onSubmit: () => void
}

/**
 * Submit, and next to it the reason when the client cannot submit yet.
 *
 * The button follows `readiness.canSubmit`, which the server computed. The server checks again
 * when the client submits. If it rejects the submit, its reason takes the place of the usual one.
 */
export function SubmitBar({ readiness, isSubmitting, failure, onSubmit }: SubmitBarProps) {
  const reasonId = useId()

  return (
    <footer className={styles.submitBar}>
      <div id={reasonId} className={styles.submitReason}>
        {failure === null ? (
          <SubmitReason readiness={readiness} />
        ) : (
          <div role="alert" className={styles.failure}>
            <p>{describeFailure(failure, SUBMIT_FAILURE)}</p>
            <BlockingList blocking={blockingFor(failure)} />
          </div>
        )}
      </div>
      <button
        type="button"
        className={styles.primaryButton}
        disabled={!readiness.canSubmit || isSubmitting}
        aria-describedby={reasonId}
        onClick={onSubmit}
      >
        {isSubmitting ? 'Submitting…' : 'Submit statements'}
      </button>
    </footer>
  )
}

function SubmitReason({ readiness }: { readiness: Readiness }) {
  if (readiness.total === 0) {
    return <p>Add at least one provider before you submit.</p>
  }
  if (readiness.canSubmit) {
    return <p>Every provider has a recent statement. You can submit.</p>
  }
  return (
    <>
      <p>You cannot submit yet.</p>
      <BlockingList blocking={readiness.blocking} />
    </>
  )
}

/** "HSBC is Missing", "Vanguard is Outdated": one line for each provider that blocks the submit. */
function BlockingList({ blocking }: { blocking: readonly Blocker[] }) {
  if (blocking.length === 0) {
    return null
  }
  return (
    <ul className={styles.blockingList}>
      {blocking.map((blocker) => (
        <li key={blocker.providerId}>
          {blocker.providerName} is {STATUS_LABEL[blocker.status]}
        </li>
      ))}
    </ul>
  )
}
