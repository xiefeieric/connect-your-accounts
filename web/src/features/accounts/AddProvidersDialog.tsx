import type { UseQueryResult } from '@tanstack/react-query'
import { useEffect, useId, useRef } from 'react'
import { messageFor } from '../../api/failures'
import type { Provider } from '../../api/schemas'
import styles from './accounts.module.css'
import { ProviderPicker } from './ProviderPicker'
import { useAvailableProviders } from './useAccounts'

interface AddProvidersDialogProps {
  isAdding: boolean
  /** The sentence about the last attempt, when it failed. Otherwise `null`. */
  failure: string | null
  /** Adds the providers. Resolves to true when that worked: the dialog then closes. */
  onAdd: (providerIds: string[]) => Promise<boolean>
  /** Called when the dialog has closed, for any reason. The page then removes it. */
  onClose: () => void
}

/**
 * The page renders this component only while the dialog is open.
 *
 * It uses the browser's own <dialog>. `showModal()` gives the focus trap, the Escape key and the
 * return of focus to the "Add providers" button, with no code here.
 *
 * The request that adds the providers is not made here. The Escape key closes the dialog also
 * while that request is in flight, and the page must still be able to report how it ended.
 */
export function AddProvidersDialog({ isAdding, failure, onAdd, onClose }: AddProvidersDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const providers = useAvailableProviders()

  useEffect(() => {
    const dialog = dialogRef.current
    // In development React runs an effect twice. The check makes the second run do nothing.
    if (dialog !== null && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  /** Closes the dialog. The browser then fires `close`, which calls `onClose`. */
  function close(): void {
    dialogRef.current?.close()
  }

  async function handleAdd(providerIds: string[]): Promise<void> {
    if (await onAdd(providerIds)) {
      close()
    }
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <div className={styles.dialogBody}>
        <h2 id={titleId} className={styles.dialogTitle}>
          Add providers
        </h2>
        {providers.data !== undefined ? (
          <ProviderPicker
            providers={providers.data}
            isAdding={isAdding}
            failure={failure}
            onAdd={handleAdd}
            onCancel={close}
          />
        ) : (
          <ProvidersNotLoaded providers={providers} onCancel={close} />
        )}
      </div>
    </dialog>
  )
}

interface ProvidersNotLoadedProps {
  providers: UseQueryResult<Provider[]>
  onCancel: () => void
}

/** What the dialog shows while the list of providers is loading, or after the load failed. */
function ProvidersNotLoaded({ providers, onCancel }: ProvidersNotLoadedProps) {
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
