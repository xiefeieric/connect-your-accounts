import type { Account } from '../../api/schemas'
import { AccountRow, type ChangeNotice } from './AccountRow'
import styles from './accounts.module.css'
import { filterLabel, matchesFilter, type StatusFilterValue } from './filter'

interface AccountListProps {
  accounts: Account[]
  filter: StatusFilterValue
  /** False after the client has submitted: the rows then have no buttons. */
  canEdit: boolean
  /** Called after a change that worked, with a sentence for the client. */
  onChanged: (notice: ChangeNotice) => void
}

/** The providers that match the filter, or the reason the list is empty. */
export function AccountList({ accounts, filter, canEdit, onChanged }: AccountListProps) {
  const visibleAccounts = accounts.filter((account) => matchesFilter(account, filter))

  if (accounts.length === 0) {
    return <p className={styles.emptyList}>You have not added any providers yet.</p>
  }
  if (visibleAccounts.length === 0) {
    return <p className={styles.emptyList}>No providers are {filterLabel(filter)}.</p>
  }
  return (
    <ul className={styles.list} aria-label="Your providers">
      {visibleAccounts.map((account) => (
        <AccountRow
          key={account.providerId}
          account={account}
          canEdit={canEdit}
          onChanged={onChanged}
        />
      ))}
    </ul>
  )
}
