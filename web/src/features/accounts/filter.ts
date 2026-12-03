import type { Account, StatementStatus } from '../../api/schemas'
import { STATUS_LABEL } from './format'

/** What the list shows: every provider, or the providers with one status. */
export type StatusFilterValue = 'ALL' | StatementStatus

export const FILTER_OPTIONS: readonly StatusFilterValue[] = [
  'ALL',
  'MISSING',
  'OUTDATED',
  'UPLOADED',
]

export function matchesFilter(account: Account, filter: StatusFilterValue): boolean {
  return filter === 'ALL' || account.status === filter
}

export function filterLabel(filter: StatusFilterValue): string {
  return filter === 'ALL' ? 'All' : STATUS_LABEL[filter]
}
