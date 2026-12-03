import type { UseQueryResult } from '@tanstack/react-query'
import { useEffect, useId, useRef } from 'react'
import { messageFor } from '../../api/client'
import type { Provider } from '../../api/schemas'
import styles from './accounts.module.css'
import { ProviderPicker } from './ProviderPicker'
import { useAvailableProviders } from './useAccounts'

interface AddProvidersDialogProps {
  /** Called after the providers were added, with a sentence for the client. */
  onAdded: (message: string) => void
  /** Called when the dialog has closed, for any reason. The page then removes it. */
  onClose: () => void
}

/**
 * The page renders this component only while the dialog is open.
 *
 * It uses the browser's own <dialog>. `showModal()` gives the focus trap, the Escape key and the
 * return of focus to the "Add providers" button, with no code here.
 */
export function AddProvidersDialog({ onAdded, onClose }: AddProvidersDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const providers = useAvailableProviders()

  useEffect(() => {
    const dialog = dialogRef.current
    // In development React runs an effect twice. Opening an open dialog again throws an error.
    if (dialog !== null && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  /** Closes the dialog. The browser then fires `close`, which calls `onClose`. */
  function close(): void {
    dialogRef.current?.close()
  }

  function handleAdded(message: string): void {
    onAdded(message)
    close()
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <div className={styles.dialogBody}>
        <h2 id={titleId} className={styles.dialogTitle}>
          Add providers
        </h2>
        <DialogContent providers={providers} onAdded={handleAdded} onCancel={close} />
      </div>
    </dialog>
  )
}

interface DialogContentProps {
  providers: UseQueryResult<Provider[]>
  onAdded: (message: string) => void
  onCancel: () => void
}

function DialogContent({ providers, onAdded, onCancel }: DialogContentProps) {
  if (providers.data !== undefined) {
    return <ProviderPicker providers={providers.data} onAdded={onAdded} onCancel={onCancel} />
  }
  return (
    <>
      {providers.isPending ? (
        <p className={styles.hint}>Loading providers…</p>
      ) : (
        <div role="alert" className={styles.failure}>
          <p>We could not load the providers. {messageFor(providers.error)}</p>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => providers.refetch()}
          >
            Try again
          </button>
        </div>
      )}
      <div className={styles.dialogActions}>
        <button type="button" className={styles.secondaryButton} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </>
  )
}
