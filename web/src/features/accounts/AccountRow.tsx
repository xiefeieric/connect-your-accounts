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
  /** False after the client has submitted: the row then has no buttons. */
  canEdit: boolean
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
export function AccountRow({ account, canEdit, onChanged }: AccountRowProps) {
  const nameId = useId()
  const [isUploadFormOpen, setUploadFormOpen] = useState(false)
  const upload = useUploadStatement()
  const removal = useRemoveProvider()
  const { providerId, providerName, statement, status } = account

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
      {canEdit && (
        <RowActions
          providerName={providerName}
          uploadLabel={statement === null ? 'Upload statement' : 'Replace statement'}
          isUploadFormOpen={isUploadFormOpen}
          isRemoving={removal.isPending}
          onOpenUploadForm={() => setUploadFormOpen(true)}
          onRemove={handleRemove}
        />
      )}
      {canEdit && isUploadFormOpen && (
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

interface RowActionsProps {
  providerName: string
  uploadLabel: string
  isUploadFormOpen: boolean
  isRemoving: boolean
  onOpenUploadForm: () => void
  onRemove: () => void
}

/** Every row has the same two buttons, so each `aria-label` adds the provider's name. */
function RowActions({
  providerName,
  uploadLabel,
  isUploadFormOpen,
  isRemoving,
  onOpenUploadForm,
  onRemove,
}: RowActionsProps) {
  return (
    <div className={styles.rowActions}>
      {!isUploadFormOpen && (
        <button
          type="button"
          className={styles.secondaryButton}
          aria-label={`${uploadLabel} for ${providerName}`}
          onClick={onOpenUploadForm}
        >
          {uploadLabel}
        </button>
      )}
      <button
        type="button"
        className={styles.quietButton}
        aria-label={isRemoving ? `Removing ${providerName}…` : `Remove ${providerName}`}
        disabled={isRemoving}
        onClick={onRemove}
      >
        {isRemoving ? 'Removing…' : 'Remove'}
      </button>
    </div>
  )
}
