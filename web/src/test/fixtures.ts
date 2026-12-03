import type { Account, AccountsOverview, Provider } from '../api/schemas'

/** The four accounts the real server starts with, as it sends them on 3 December 2026. */
export const barclays: Account = {
  providerId: 'barclays',
  providerName: 'Barclays',
  status: 'UPLOADED',
  statement: { fileName: 'barclays_statement.pdf', statementDate: '2026-11-13' },
}

export const hsbcMissing: Account = {
  providerId: 'hsbc',
  providerName: 'HSBC',
  status: 'MISSING',
  statement: null,
}

export const vanguardOutdated: Account = {
  providerId: 'vanguard',
  providerName: 'Vanguard',
  status: 'OUTDATED',
  statement: { fileName: 'vanguard_statement.pdf', statementDate: '2026-07-03' },
}

export const fidelity: Account = {
  providerId: 'fidelity',
  providerName: 'Fidelity',
  status: 'UPLOADED',
  statement: { fileName: 'fidelity_statement.pdf', statementDate: '2026-10-03' },
}

export const hsbcUploaded: Account = {
  ...hsbcMissing,
  status: 'UPLOADED',
  statement: { fileName: 'hsbc_november.pdf', statementDate: '2026-11-28' },
}

/** HSBC after the client uploaded a statement that is more than 3 months old. */
export const hsbcOutdated: Account = {
  ...hsbcMissing,
  status: 'OUTDATED',
  statement: { fileName: 'hsbc_january.pdf', statementDate: '2026-01-05' },
}

export const vanguardUploaded: Account = {
  ...vanguardOutdated,
  status: 'UPLOADED',
  statement: { fileName: 'vanguard_november.pdf', statementDate: '2026-11-30' },
}

export const monzoMissing: Account = {
  providerId: 'monzo',
  providerName: 'Monzo',
  status: 'MISSING',
  statement: null,
}

export const nestMissing: Account = {
  providerId: 'nest',
  providerName: 'Nest Pensions',
  status: 'MISSING',
  statement: null,
}

/** The known providers that the client has not added yet. */
export const availableProviders: Provider[] = [
  { id: 'aviva', name: 'Aviva' },
  { id: 'monzo', name: 'Monzo' },
  { id: 'nest', name: 'Nest Pensions' },
]

/** Every known provider, including one that the client has already added. */
export const knownProviders: Provider[] = [
  { id: 'barclays', name: 'Barclays' },
  ...availableProviders,
]

/**
 * The overview the server sends for these accounts. The readiness is worked out from the statuses
 * so that a fixture cannot contradict itself.
 */
export function overviewOf(
  accounts: Account[],
  submittedAt: string | null = null,
): AccountsOverview {
  const blocking = accounts
    .filter((account) => account.status !== 'UPLOADED')
    .map(({ providerId, providerName, status }) => ({ providerId, providerName, status }))
  return {
    accounts,
    readiness: {
      ready: accounts.length - blocking.length,
      total: accounts.length,
      canSubmit: accounts.length > 0 && blocking.length === 0,
      blocking,
    },
    submittedAt,
  }
}

/** Barclays Uploaded, HSBC Missing, Vanguard Outdated, Fidelity Uploaded: 2 of 4 ready. */
export const startingOverview = overviewOf([barclays, hsbcMissing, vanguardOutdated, fidelity])

export const allUploadedOverview = overviewOf([barclays, hsbcUploaded, vanguardUploaded, fidelity])
