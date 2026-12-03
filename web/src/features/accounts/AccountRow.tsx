import { useId, useRef, useState, type RefObject } from 'react'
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
  /**
   * Called after a change that worked, with a sentence for the client. `focusNeedsAHome` is true
   * when the change takes away the control that has the keyboard focus.
   */
  onChanged: (message: string, focusNeedsAHome: boolean) => void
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
  const rowRef = useRef<HTMLLIElement>(null)
  const uploadButtonRef = useRef<HTMLButtonElement>(null)
  const [isUploadFormOpen, setUploadFormOpen] = useState(false)
  const upload = useUploadStatement()
  const removal = useRemoveProvider()
  const { providerId, providerName, statement } = account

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
    onChanged(`Statement uploaded for ${providerName}.`, false)
    // The form goes away with the button that had focus.
    if (focusNeedsAHome()) {
      focusUploadButton()
    }
  }

  async function handleRemove(): Promise<void> {
    try {
      await removal.mutateAsync(providerId)
    } catch {
      return // `removal.error` holds the reason, and the row shows it below.
    }
    onChanged(`${providerName} removed.`, focusNeedsAHome())
  }

  /**
   * True when the keyboard focus is in this row, or is already lost. False when the client moved
   * to another control while the request ran: the focus then stays where they put it.
   */
  function focusNeedsAHome(): boolean {
    const focused = document.activeElement
    return focused === document.body || (rowRef.current?.contains(focused) ?? false)
  }

  function closeUploadForm(): void {
    upload.reset()
    setUploadFormOpen(false)
    focusUploadButton()
  }

  function focusUploadButton(): void {
    uploadButtonRef.current?.focus()
  }

  return (
    <li ref={rowRef} className={styles.row} aria-labelledby={nameId}>
      <RowSummary account={account} nameId={nameId} />
      {canEdit && (
        <RowActions
          providerName={providerName}
          uploadLabel={statement === null ? 'Upload statement' : 'Replace statement'}
          uploadButtonRef={uploadButtonRef}
          isUploadFormOpen={isUploadFormOpen}
          isRemoving={removal.isPending}
          onToggleUploadForm={() =>
            isUploadFormOpen ? closeUploadForm() : setUploadFormOpen(true)
          }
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

/** The name, the status and the statement of one provider. */
function RowSummary({ account, nameId }: { account: Account; nameId: string }) {
  return (
    <div>
      <div className={styles.rowHead}>
        <h2 id={nameId} className={styles.providerName}>
          {account.providerName}
        </h2>
        {/* The status is always written out. Colour only supports it. */}
        <span className={`${styles.pill} ${PILL_STYLE[account.status]}`}>
          {STATUS_LABEL[account.status]}
        </span>
      </div>
      <StatementDetails account={account} />
    </div>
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
  uploadButtonRef: RefObject<HTMLButtonElement | null>
  isUploadFormOpen: boolean
  isRemoving: boolean
  onToggleUploadForm: () => void
  onRemove: () => void
}

/** Every row has the same two buttons, so each `aria-label` adds the provider's name. */
function RowActions({
  providerName,
  uploadLabel,
  uploadButtonRef,
  isUploadFormOpen,
  isRemoving,
  onToggleUploadForm,
  onRemove,
}: RowActionsProps) {
  return (
    <div className={styles.rowActions}>
      {/* This button stays while the form is open, so that focus can come back to it. */}
      <button
        ref={uploadButtonRef}
        type="button"
        className={styles.secondaryButton}
        aria-label={`${uploadLabel} for ${providerName}`}
        aria-expanded={isUploadFormOpen}
        onClick={onToggleUploadForm}
      >
        {uploadLabel}
      </button>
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
