import type { StatementStatus } from '../../api/schemas'

/** The brief's words for the three states. */
export const STATUS_LABEL: Record<StatementStatus, string> = {
  MISSING: 'Missing',
  UPLOADED: 'Uploaded',
  OUTDATED: 'Outdated',
}

const STATEMENT_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const SUBMITTED_AT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/London',
})

const NAMES = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' })

/** ["Monzo", "Nest Pensions"] becomes "Monzo and Nest Pensions". */
export function formatNames(names: string[]): string {
  return NAMES.format(names)
}

/**
 * "2026-11-13" becomes "13 Nov 2026".
 *
 * A date without a time is read as midnight UTC. It is also formatted in UTC, so the day does not
 * shift for a reader who is west of the United Kingdom.
 */
export function formatStatementDate(isoDate: string): string {
  return STATEMENT_DATE.format(new Date(isoDate))
}

/** "2026-12-03T10:00:00Z" becomes "3 Dec 2026, 10:00", in United Kingdom time. */
export function formatSubmittedAt(isoInstant: string): string {
  return SUBMITTED_AT.format(new Date(isoInstant))
}
