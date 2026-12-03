import type { Account } from '../../api/schemas'
import styles from './accounts.module.css'
import { FILTER_OPTIONS, filterLabel, matchesFilter, type StatusFilterValue } from './filter'

interface StatusFilterProps {
  accounts: Account[]
  value: StatusFilterValue
  onChange: (value: StatusFilterValue) => void
}

/** Radio buttons, so the choice works with the keyboard without any extra code. */
export function StatusFilter({ accounts, value, onChange }: StatusFilterProps) {
  return (
    <fieldset className={styles.filter}>
      <legend className={styles.filterLegend}>Show</legend>
      {FILTER_OPTIONS.map((option) => {
        const count = accounts.filter((account) => matchesFilter(account, option)).length
        return (
          <label key={option} className={styles.filterOption}>
            <input
              type="radio"
              name="status-filter"
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {filterLabel(option)} ({count})
          </label>
        )
      })}
    </fieldset>
  )
}
