import { ApiError, GENERAL_FAILURE } from './client'
import type { Blocker } from './schemas'

/** The two ways to begin the sentence about a change that failed. */
export interface FailureLeads {
  /** The request was refused, so the change was not made. */
  rejected: string
  /** The page does not know whether the server made the change. */
  unconfirmed: string
}

/** A sentence for the screen. An error that did not come from a request gets a general sentence. */
export function messageFor(error: unknown): string {
  return error instanceof ApiError ? error.message : GENERAL_FAILURE
}

/** The providers that block a submit, when the server named them. Empty for any other error. */
export function blockingFor(error: unknown): readonly Blocker[] {
  return error instanceof ApiError ? error.blocking : []
}

/**
 * The whole sentence about a change that failed.
 *
 * Only a status from 400 to 499 means that the change was not made: the request was refused. In
 * every other case the server may have made the change, so the sentence says that the page could
 * not confirm it:
 *
 * - no answer (no connection, or the time limit);
 * - a status of 500 or above, from the server or from a gateway that lost the server;
 * - a successful answer that the page could not read.
 */
export function describeFailure(error: unknown, leads: FailureLeads): string {
  const lead = wasRefused(error) ? leads.rejected : leads.unconfirmed
  return `${lead} ${messageFor(error)}`
}

const FIRST_REFUSAL_STATUS = 400
const FIRST_SERVER_FAILURE_STATUS = 500

function wasRefused(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status === null) {
    return false
  }
  return error.status >= FIRST_REFUSAL_STATUS && error.status < FIRST_SERVER_FAILURE_STATUS
}
