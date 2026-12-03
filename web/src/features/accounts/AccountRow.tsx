import { useId, useState } from 'react'
import type { StatementUpload } from '../../api/accounts'
import { messageFor } from '../../api/client'
import type { Account, StatementStatus } from '../../api/schemas'
import styles from './accounts.module.css'
import { formatStatementDate, STATUS_LABEL } from './format'
import { UploadStatementForm } from './UploadStatementForm'
import { useRemoveProvider, useUploadStatement } from './useAccounts'

interface AccountRowProps {
  account: Account
  /** Called after a change that worked, with a sentence for the client. */
  onChanged: (message: string) => void
}

const PILL_STYLE: Record<StatementStatus, string> = {
  MISSING: styles.pillMissing,
  UPLOADED: styles.pillUploaded,
  OUTDATED: styles.pillOutdated,
}

/**
 * One provider. The row owns its two changes (upload and remove), so "in progress" and "failed"
 * belong to this row only.
 */
export function AccountRow({ account, onChanged }: AccountRowProps) {
  const nameId = useId()
  const [isUploadFormOpen, setUploadFormOpen] = useState(false)
  const upload = useUploadStatement()
  const removal = useRemoveProvider()
  const { providerId, providerName, statement, status } = account
  const uploadLabel = statement === null ? 'Upload statement' : 'Replace statement'

  // Both handlers wait for the change with `mutateAsync`. A change that worked can take this row out
  // of the list (removed, or it no longer matches the filter). A promise still settles then. The
  // callbacks of `mutate` are documented not to run for a component that has gone.
  async function handleUpload(statementUpload: StatementUpload): Promise<void> {
    try {
      await upload.mutateAsync({ providerId, upload: statementUpload })
    } catch {
      return // `upload.error` holds the reason, and the form shows it.
    }
    setUploadFormOpen(false)
    onChanged(`Statement uploaded for ${providerName}.`)
  }

  async function handleRemove(): Promise<void> {
    try {
      await removal.mutateAsync(providerId)
    } catch {
      return // `removal.error` holds the reason, and the row shows it below.
    }
    onChanged(`${providerName} removed.`)
  }

  function closeUploadForm(): void {
    upload.reset()
    setUploadFormOpen(false)
  }

  return (
    <li className={styles.row} aria-labelledby={nameId}>
      <div>
        <div className={styles.rowHead}>
          <h2 id={nameId} className={styles.providerName}>
            {providerName}
          </h2>
          {/* The status is always written out. Colour only supports it. */}
          <span className={`${styles.pill} ${PILL_STYLE[status]}`}>{STATUS_LABEL[status]}</span>
        </div>
        <StatementDetails account={account} />
      </div>
      <div className={styles.rowActions}>
        {/* Every row has the same buttons, so each `aria-label` adds the provider's name. */}
        {!isUploadFormOpen && (
          <button
            type="button"
            className={styles.secondaryButton}
            aria-label={`${uploadLabel} for ${providerName}`}
            onClick={() => setUploadFormOpen(true)}
          >
            {uploadLabel}
          </button>
        )}
        <button
          type="button"
          className={styles.quietButton}
          aria-label={removal.isPending ? `Removing ${providerName}…` : `Remove ${providerName}`}
          disabled={removal.isPending}
          onClick={handleRemove}
        >
          {removal.isPending ? 'Removing…' : 'Remove'}
        </button>
      </div>
      {isUploadFormOpen && (
        <UploadStatementForm
          isPending={upload.isPending}
          failure={upload.isError ? messageFor(upload.error) : null}
          onSubmit={handleUpload}
          onCancel={closeUploadForm}
        />
      )}
      {removal.isError && (
        <p role="alert" className={`${styles.rowWide} ${styles.failure}`}>
          {providerName} was not removed. {messageFor(removal.error)}
        </p>
      )}
    </li>
  )
}

function StatementDetails({ account }: { account: Account }) {
  const { statement, status } = account
  if (statement === null) {
    return <p className={styles.statement}>No statement yet</p>
  }
  return (
    <div className={styles.statement}>
      <p className={styles.fileName}>{statement.fileName}</p>
      <p>
        Dated {formatStatementDate(statement.statementDate)}
        {status === 'OUTDATED' && '. It is more than 3 months old, so it no longer counts.'}
      </p>
    </div>
  )
}
