import { ApiError, GENERAL_FAILURE } from './client'
import type { Blocker } from './schemas'

/** The two ways to begin the sentence about a change that failed. */
export interface FailureLeads {
  /** The server answered that it did not make the change. */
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
 * Only an error status from the server means that the change was not made. A request without an
 * answer (no connection, or the time limit) may still have reached the server, so the sentence
 * then says that the page could not confirm the change.
 */
export function describeFailure(error: unknown, leads: FailureLeads): string {
  const lead = wasRejectedByServer(error) ? leads.rejected : leads.unconfirmed
  return `${lead} ${messageFor(error)}`
}

const FIRST_ERROR_STATUS = 400

function wasRejectedByServer(error: unknown): boolean {
  return error instanceof ApiError && error.status !== null && error.status >= FIRST_ERROR_STATUS
}
