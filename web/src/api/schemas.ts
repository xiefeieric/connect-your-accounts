import { z } from 'zod'

/**
 * The shapes of the server's answers. Each answer is checked against its schema when it arrives,
 * and the TypeScript types below are derived from the same schemas, so the two cannot drift apart.
 */

export const statementStatusSchema = z.enum(['MISSING', 'UPLOADED', 'OUTDATED'])

const statementSchema = z.object({
  fileName: z.string(),
  statementDate: z.iso.date(),
})

export const accountSchema = z.object({
  providerId: z.string(),
  providerName: z.string(),
  status: statementStatusSchema,
  statement: statementSchema.nullable(),
})

const blockerSchema = z.object({
  providerId: z.string(),
  providerName: z.string(),
  status: statementStatusSchema,
})

const readinessSchema = z.object({
  ready: z.number(),
  total: z.number(),
  canSubmit: z.boolean(),
  blocking: z.array(blockerSchema),
})

export const accountsOverviewSchema = z.object({
  accounts: z.array(accountSchema),
  readiness: readinessSchema,
  submittedAt: z.iso.datetime().nullable(),
})

export const providerSchema = z.object({
  id: z.string(),
  name: z.string(),
})

export const submissionSchema = z.object({
  submittedAt: z.iso.datetime(),
})

/** An error answer (RFC 9457). `blocking` is present when the server rejects a submit. */
export const problemSchema = z.object({
  status: z.number(),
  detail: z.string(),
  blocking: z.array(blockerSchema).optional(),
})

export type StatementStatus = z.infer<typeof statementStatusSchema>
export type Account = z.infer<typeof accountSchema>
export type Blocker = z.infer<typeof blockerSchema>
export type Readiness = z.infer<typeof readinessSchema>
export type AccountsOverview = z.infer<typeof accountsOverviewSchema>
export type Provider = z.infer<typeof providerSchema>
export type Submission = z.infer<typeof submissionSchema>
