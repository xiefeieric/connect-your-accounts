import type { ZodType } from 'zod'
import { problemSchema, type Blocker } from './schemas'

export const GENERAL_FAILURE = 'Something went wrong on our side. Please try again.'
const NOT_REACHED = 'We could not reach the server. Check your connection and try again.'
const NO_ANSWER_IN_TIME = 'The server took too long to answer. Please try again.'
const NOT_UNDERSTOOD = 'The server sent an answer that this page does not understand.'

/** A request that gets no answer fails after this time, so the client never waits without end. */
const REQUEST_TIMEOUT_MS = 10_000

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** A request that failed. `message` is a sentence that the screen can show to the client. */
export class ApiError extends Error {
  /** The HTTP status, or `null` when there was no answer: no connection, or the time limit. */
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
  const timeLimit = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const response = await fetch(path, toRequestInit(method, timeLimit, body)).catch(
    (cause: unknown) => {
      // The signal says whether the time limit ended the request. The error does not: Chrome and
      // Firefox name it `TimeoutError`, and Safari names it `AbortError`.
      throw new ApiError(timeLimit.aborted ? NO_ANSWER_IN_TIME : NOT_REACHED, null, [], cause)
    },
  )
  if (!response.ok) {
    throw await toApiError(response)
  }
  return response
}

function toRequestInit(method: Method, signal: AbortSignal, body?: unknown): RequestInit {
  if (body === undefined) {
    return { method, signal }
  }
  return {
    method,
    signal,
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
