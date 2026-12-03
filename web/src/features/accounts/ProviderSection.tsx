import { useEffect, useRef, useState } from 'react'
import { describeFailure, type FailureLeads } from '../../api/failures'
import type { Account } from '../../api/schemas'
import { AccountList } from './AccountList'
import type { ChangeNotice } from './AccountRow'
import styles from './accounts.module.css'
import { AddProvidersDialog } from './AddProvidersDialog'
import type { StatusFilterValue } from './filter'
import { formatNames } from './format'
import { StatusFilter } from './StatusFilter'
import { useAddProviders } from './useAccounts'

const ADD_FAILURE: FailureLeads = {
  rejected: 'The providers were not added.',
  unconfirmed: 'We could not confirm that the providers were added.',
}

const NO_NOTICE: ChangeNotice = { text: '', tone: 'success' }

const NOTICE_STYLE: Record<ChangeNotice['tone'], string> = {
  success: styles.notice,
  caution: `${styles.notice} ${styles.noticeCaution}`,
}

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
  const [notice, setNotice] = useState(NO_NOTICE)
  const noticeRef = useRef<HTMLParagraphElement>(null)
  // This request belongs to the section, not to the dialog. The Escape key closes the dialog also
  // while the request is in flight, and the section then says how the request ended.
  const addition = useAddProviders()
  const addFailure = addition.isError ? describeFailure(addition.error, ADD_FAILURE) : null

  // A change can take away the control that has the keyboard focus: the row is removed, or it no
  // longer matches the filter. The browser then leaves the focus on <body>. This moves it to the
  // sentence about the change, so a keyboard user does not start again from the top of the page.
  useEffect(() => {
    if (notice.text !== '' && document.activeElement === document.body) {
      noticeRef.current?.focus({ preventScroll: true })
    }
  }, [accounts, notice])

  function handleChanged(next: ChangeNotice): void {
    setNotice(next)
    onChanged()
  }

  /** Resolves to true when the providers were added. */
  async function handleAdd(providerIds: string[]): Promise<boolean> {
    let added: Account[]
    try {
      added = await addition.mutateAsync(providerIds)
    } catch {
      return false // `addition.error` holds the reason. The dialog shows it, or this section.
    }
    const names = formatNames(added.map((account) => account.providerName))
    handleChanged({ text: `${names} added.`, tone: 'success' })
    return true
  }

  function openAddDialog(): void {
    if (addition.isPending) {
      return // The client closed the dialog while a request was in flight. That request ends first.
    }
    addition.reset()
    setAddDialogOpen(true)
  }

  function closeAddDialog(): void {
    setAddDialogOpen(false)
    // The client has seen a failure that the dialog showed. A request in flight keeps its result.
    if (!addition.isPending) {
      addition.reset()
    }
  }

  return (
    // `inert`: nothing inside takes a click, a key or focus. A change that starts while a submit
    // is in flight would make the submitted set and the list on the screen differ.
    <div className={styles.providerSection} inert={isLocked}>
      <div className={styles.toolbar}>
        <StatusFilter accounts={accounts} value={filter} onChange={setFilter} />
        {/* `aria-disabled`, not `disabled`: when the dialog closes, the browser returns the focus
            to this button, and a disabled button cannot take it. */}
        {canEdit && (
          <button
            type="button"
            className={styles.secondaryButton}
            aria-disabled={addition.isPending}
            onClick={openAddDialog}
          >
            Add providers
          </button>
        )}
      </div>
      {/* In the page from the start, also while it is empty. A screen reader announces a change
          of its text only when the element was already there. */}
      {canEdit && (
        <p ref={noticeRef} role="status" tabIndex={-1} className={NOTICE_STYLE[notice.tone]}>
          {notice.text}
        </p>
      )}
      {/* Only for a failure that arrived after the client closed the dialog. */}
      {!isAddDialogOpen && addFailure !== null && (
        <p role="alert" className={styles.failure}>
          {addFailure}
        </p>
      )}
      <AccountList
        accounts={accounts}
        filter={filter}
        canEdit={canEdit}
        onChanged={handleChanged}
      />
      {isAddDialogOpen && (
        <AddProvidersDialog
          isAdding={addition.isPending}
          failure={addFailure}
          onAdd={handleAdd}
          onClose={closeAddDialog}
        />
      )}
    </div>
  )
}
