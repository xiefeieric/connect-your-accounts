import { z } from 'zod'
import { getJson, sendJson, sendWithoutAnswer } from './client'
import {
  accountSchema,
  accountsOverviewSchema,
  providerSchema,
  submissionSchema,
  type Account,
  type AccountsOverview,
  type Provider,
  type Submission,
} from './schemas'

/** There is no real file handling: an upload is a file name and the date of the statement. */
export interface StatementUpload {
  fileName: string
  /** ISO date, for example `2026-11-28`. */
  statementDate: string
}

/** The client's accounts with their statuses, and whether the client can submit. */
export function getAccountsOverview(): Promise<AccountsOverview> {
  return getJson('/api/accounts', accountsOverviewSchema)
}

/** The known providers that the client has not added yet. */
export function getAvailableProviders(): Promise<Provider[]> {
  return getJson('/api/providers?available=true', z.array(providerSchema))
}

export function addProviders(providerIds: string[]): Promise<Account[]> {
  return sendJson('POST', '/api/accounts', { providerIds }, z.array(accountSchema))
}

export function removeProvider(providerId: string): Promise<void> {
  return sendWithoutAnswer('DELETE', accountPath(providerId))
}

export function uploadStatement(providerId: string, upload: StatementUpload): Promise<Account> {
  return sendJson('PUT', `${accountPath(providerId)}/statement`, upload, accountSchema)
}

export function submitAccounts(): Promise<Submission> {
  return sendJson('POST', '/api/submission', undefined, submissionSchema)
}

function accountPath(providerId: string): string {
  return `/api/accounts/${encodeURIComponent(providerId)}`
}
