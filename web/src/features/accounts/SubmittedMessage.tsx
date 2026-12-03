import styles from './accounts.module.css'
import { formatSubmittedAt } from './format'

interface SubmittedMessageProps {
  /** ISO instant, for example `2026-12-03T10:00:00Z`. */
  submittedAt: string
}

/** The confirmation after a submit. It is also what a client sees who comes back later. */
export function SubmittedMessage({ submittedAt }: SubmittedMessageProps) {
  return (
    <section role="status" className={styles.success}>
      <h2 className={styles.successTitle}>Statements submitted</h2>
      <p>
        We received your statements on {formatSubmittedAt(submittedAt)} (UK time). You do not need
        to do anything else.
      </p>
    </section>
  )
}
