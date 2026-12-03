import { useRef, useState } from 'react'
import { messageFor } from '../../api/client'
import type { Account } from '../../api/schemas'
import { AccountList } from './AccountList'
import styles from './accounts.module.css'
import { AddProvidersDialog } from './AddProvidersDialog'
import type { StatusFilterValue } from './filter'
import { formatNames } from './format'
import { StatusFilter } from './StatusFilter'
import { useAddProviders } from './useAccounts'

interface ProviderSectionProps {
  accounts: Account[]
  /** False after the client has submitted: no "Add providers" and no buttons in the rows. */
  canEdit: boolean
  /** True while a submit is in flight: this section then takes no input. */
  isLocked: boolean
  /** Called after a change that worked. */
  onChanged: () => void
}

/**
 * The filter, "Add providers", the sentence about the last change, and the list.
 *
 * Its state is view state only: the filter, whether the dialog is open, and that sentence.
 */
export function ProviderSection({ accounts, canEdit, isLocked, onChanged }: ProviderSectionProps) {
  const [filter, setFilter] = useState<StatusFilterValue>('ALL')
  const [isAddDialogOpen, setAddDialogOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const noticeRef = useRef<HTMLParagraphElement>(null)
  // This request belongs to the section, not to the dialog. The Escape key closes the dialog also
  // while the request is in flight, and the section then says how the request ended.
  const addition = useAddProviders()
  const addFailure = addition.isError ? messageFor(addition.error) : null

  function handleChanged(message: string): void {
    setNotice(message)
    onChanged()
  }

  function handleRowChanged(message: string, focusNeedsAHome: boolean): void {
    handleChanged(message)
    // A removed row takes the focused button with it. Focus moves to the sentence about the
    // change, so a keyboard user does not start again from the top of the page.
    if (focusNeedsAHome) {
      noticeRef.current?.focus({ preventScroll: true })
    }
  }

  /** Resolves to true when the providers were added. */
  async function handleAdd(providerIds: string[]): Promise<boolean> {
    let added: Account[]
    try {
      added = await addition.mutateAsync(providerIds)
    } catch {
      return false // `addition.error` holds the reason. The dialog shows it, or this section.
    }
    handleChanged(`${formatNames(added.map((account) => account.providerName))} added.`)
    return true
  }

  /** Opening and closing both forget the last attempt, unless that attempt is still in flight. */
  function setDialogOpen(isOpen: boolean): void {
    if (!addition.isPending) {
      addition.reset()
    }
    setAddDialogOpen(isOpen)
  }

  return (
    // `inert`: nothing inside takes a click, a key or focus. A change that starts while a submit
    // is in flight would make the submitted set and the list on the screen differ.
    <div className={styles.providerSection} inert={isLocked}>
      <div className={styles.toolbar}>
        <StatusFilter accounts={accounts} value={filter} onChange={setFilter} />
        {canEdit && (
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => setDialogOpen(true)}
          >
            Add providers
          </button>
        )}
      </div>
      {/* In the page from the start, also while it is empty. A screen reader announces a change
          of its text only when the element was already there. */}
      {canEdit && (
        <p ref={noticeRef} role="status" tabIndex={-1} className={styles.notice}>
          {notice}
        </p>
      )}
      {/* Only for a failure that arrived after the client closed the dialog. */}
      {!isAddDialogOpen && addFailure !== null && (
        <p role="alert" className={styles.failure}>
          The providers were not added. {addFailure}
        </p>
      )}
      <AccountList
        accounts={accounts}
        filter={filter}
        canEdit={canEdit}
        onChanged={handleRowChanged}
      />
      {isAddDialogOpen && (
        <AddProvidersDialog
          isAdding={addition.isPending}
          failure={addFailure}
          onAdd={handleAdd}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </div>
  )
}
