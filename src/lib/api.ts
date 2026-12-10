import { clearToken, getToken } from './session'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1'
).replace(/\/$/, '')

/** A normalized API failure. `code` carries the backend's machine-readable code when present. */
export class ApiError extends Error {
  status: number
  code?: string
  fieldErrors: string[]
  constructor(status: number, message: string, code?: string, fieldErrors: string[] = []) {
    super(message)
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
  get isNetwork() {
    return this.status === 0
  }
}

type Body = Record<string, unknown> | FormData | undefined
interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: Body
  query?: Record<string, string | number | boolean | undefined | null>
  /** Use a specific bearer token instead of the session one (signup setup token). */
  token?: string
  signal?: AbortSignal
  raw?: boolean
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  const url = new URL(API_BASE_URL + path)
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
  }
  return url.toString()
}

/** NestJS returns `message` as a string or a list of validation messages. */
function parseError(status: number, data: unknown): ApiError {
  const d = (data ?? {}) as { message?: unknown; code?: unknown; error?: unknown }
  const list = Array.isArray(d.message) ? d.message.map(String) : []
  const message =
    typeof d.message === 'string'
      ? d.message
      : list[0] ?? (typeof d.error === 'string' ? d.error : 'Something went wrong. Please try again.')
  return new ApiError(status, message, typeof d.code === 'string' ? d.code : undefined, list)
}

let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn
}

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = opts
  if (import.meta.env.DEV && import.meta.env.VITE_MOCK === '1') return (await import('../mocks/handlers')).mock(path, method, body, query) as Promise<T>
  const token = opts.token ?? getToken()
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      signal,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new ApiError(0, 'You appear to be offline or the server is unreachable. Check your connection and try again.')
  }

  if (opts.raw && res.ok) return res as unknown as T

  const text = await res.text()
  let data: unknown = undefined
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!res.ok) {
    const err = parseError(res.status, data)
    // Session expired / revoked: drop the token so the router sends the user to sign in.
    if (res.status === 401 && !opts.token && getToken()) {
      clearToken()
      onUnauthorized?.()
    }
    throw err
  }
  return data as T
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}
