import { useEffect, useRef } from 'react'
import styles from './accounts.module.css'
import { formatSubmittedAt } from './format'

interface SubmittedMessageProps {
  /** ISO instant, for example `2026-12-03T10:00:00Z`. */
  submittedAt: string
  /** True when the client submitted a moment ago, on this page. */
  isNew: boolean
}

/** The confirmation after a submit. It is also what a client sees who comes back later. */
export function SubmittedMessage({ submittedAt, isNew }: SubmittedMessageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  // After the client's own submit the Submit button has gone, and focus would be lost. Focus moves
  // to the confirmation, which a screen reader then reads. A client who comes back later keeps
  // their place.
  useEffect(() => {
    if (isNew) {
      titleRef.current?.focus()
    }
  }, [isNew])

  return (
    <section className={styles.success}>
      <h2 ref={titleRef} tabIndex={-1} className={styles.successTitle}>
        Statements submitted
      </h2>
      <p>
        We received your statements on {formatSubmittedAt(submittedAt)} (UK time). You do not need
        to do anything else.
      </p>
    </section>
  )
}
