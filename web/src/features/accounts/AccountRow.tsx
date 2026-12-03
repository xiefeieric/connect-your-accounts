import { useId } from 'react'
import type { Account, StatementStatus } from '../../api/schemas'
import styles from './accounts.module.css'
import { formatStatementDate, STATUS_LABEL } from './format'

interface AccountRowProps {
  account: Account
}

const PILL_STYLE: Record<StatementStatus, string> = {
  MISSING: styles.pillMissing,
  UPLOADED: styles.pillUploaded,
  OUTDATED: styles.pillOutdated,
}

export function AccountRow({ account }: AccountRowProps) {
  const nameId = useId()

  return (
    <li className={styles.row} aria-labelledby={nameId}>
      <h2 id={nameId} className={styles.providerName}>
        {account.providerName}
      </h2>
      {/* The status is always written out. Colour only supports it. */}
      <span className={`${styles.pill} ${PILL_STYLE[account.status]}`}>
        {STATUS_LABEL[account.status]}
      </span>
      <StatementDetails account={account} />
    </li>
  )
}

function StatementDetails({ account }: AccountRowProps) {
  const { statement, status } = account
  if (statement === null) {
    return <p className={styles.statement}>No statement yet</p>
  }
  return (
    <div className={styles.statement}>
      <p className={styles.fileName}>{statement.fileName}</p>
      <p className={styles.statementDate}>
        Dated {formatStatementDate(statement.statementDate)}
        {status === 'OUTDATED' && '. It is more than 3 months old, so it no longer counts.'}
      </p>
    </div>
  )
}
