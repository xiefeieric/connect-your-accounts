import type { ZodType } from 'zod'
import { problemSchema, type Blocker } from './schemas'

const GENERAL_FAILURE = 'Something went wrong on our side. Please try again.'
const NOT_REACHED = 'We could not reach the server. Check your connection and try again.'
const NOT_UNDERSTOOD = 'The server sent an answer that this page does not understand.'

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** A request that failed. `message` is a sentence that the screen can show to the client. */
export class ApiError extends Error {
  /** The HTTP status, or `null` when the request never reached the server. */
  readonly status: number | null
  /** The providers that block a submit. Empty for every other error. */
  readonly blocking: readonly Blocker[]

  constructor(
    message: string,
    status: number | null,
    blocking: readonly Blocker[] = [],
    cause?: unknown,
  ) {
    super(message, { cause })
    this.name = 'ApiError'
    this.status = status
    this.blocking = blocking
  }
}

/** A sentence for the screen. An error that did not come from a request gets a general sentence. */
export function messageFor(error: unknown): string {
  return error instanceof ApiError ? error.message : GENERAL_FAILURE
}

/** The providers that block a submit, when the server named them. Empty for any other error. */
export function blockingFor(error: unknown): readonly Blocker[] {
  return error instanceof ApiError ? error.blocking : []
}

export async function getJson<T>(path: string, schema: ZodType<T>): Promise<T> {
  return parseAnswer(await send('GET', path), schema)
}

export async function sendJson<T>(
  method: Method,
  path: string,
  body: unknown,
  schema: ZodType<T>,
): Promise<T> {
  return parseAnswer(await send(method, path, body), schema)
}

export async function sendWithoutAnswer(method: Method, path: string): Promise<void> {
  await send(method, path)
}

async function send(method: Method, path: string, body?: unknown): Promise<Response> {
  const response = await fetch(path, toRequestInit(method, body)).catch((cause: unknown) => {
    throw new ApiError(NOT_REACHED, null, [], cause)
  })
  if (!response.ok) {
    throw await toApiError(response)
  }
  return response
}

function toRequestInit(method: Method, body?: unknown): RequestInit {
  if (body === undefined) {
    return { method }
  }
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

/** A body that is not JSON becomes `null`, which no schema accepts. */
async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null)
}

async function toApiError(response: Response): Promise<ApiError> {
  const problem = problemSchema.safeParse(await readJson(response))
  if (!problem.success) {
    return new ApiError(GENERAL_FAILURE, response.status)
  }
  return new ApiError(problem.data.detail, response.status, problem.data.blocking ?? [])
}

async function parseAnswer<T>(response: Response, schema: ZodType<T>): Promise<T> {
  const answer = schema.safeParse(await readJson(response))
  if (!answer.success) {
    throw new ApiError(NOT_UNDERSTOOD, response.status, [], answer.error)
  }
  return answer.data
}
