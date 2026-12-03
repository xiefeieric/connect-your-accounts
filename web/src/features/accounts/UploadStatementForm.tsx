import { useState, type SubmitEvent } from 'react'
import type { StatementUpload } from '../../api/accounts'
import styles from './accounts.module.css'

interface UploadStatementFormProps {
  isPending: boolean
  /** The reason the last attempt failed, or `null`. */
  failure: string | null
  onSubmit: (upload: StatementUpload) => void
  onCancel: () => void
}

const MAX_FILE_NAME_LENGTH = 255

/**
 * There is no real file handling: the client types a file name and picks the statement date.
 *
 * The browser checks that both fields are filled in. The server decides everything else, for
 * example that the date is not in the future, and `failure` shows its reason.
 */
export function UploadStatementForm({
  isPending,
  failure,
  onSubmit,
  onCancel,
}: UploadStatementFormProps) {
  const [fileName, setFileName] = useState('')
  const [statementDate, setStatementDate] = useState('')

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSubmit({ fileName, statementDate })
  }

  return (
    <form className={`${styles.rowWide} ${styles.form}`} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>File name</span>
        <input
          className={styles.input}
          type="text"
          value={fileName}
          onChange={(event) => setFileName(event.target.value)}
          placeholder="statement.pdf"
          maxLength={MAX_FILE_NAME_LENGTH}
          required
          autoFocus
        />
      </label>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>Statement date</span>
        <input
          className={styles.input}
          type="date"
          value={statementDate}
          onChange={(event) => setStatementDate(event.target.value)}
          required
        />
      </label>
      <div className={styles.formActions}>
        <button type="submit" className={styles.primaryButton} disabled={isPending}>
          {isPending ? 'Uploading…' : 'Upload'}
        </button>
        <button
          type="button"
          className={styles.secondaryButton}
          disabled={isPending}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
      {failure !== null && (
        <p role="alert" className={`${styles.formMessage} ${styles.failure}`}>
          The statement was not uploaded. {failure}
        </p>
      )}
    </form>
  )
}
