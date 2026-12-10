/**
 * Access-token storage.
 *
 * The API issues a bearer token (no refresh token, no httpOnly cookie), so the
 * client must hold it. We keep it in sessionStorage by default (cleared when the
 * tab closes) and only use localStorage when the user ticks "Remember me".
 * The token is never logged, never put in a URL, and is cleared on any 401.
 */
const KEY = 'paysplit.token'

type Listener = (token: string | null) => void
const listeners = new Set<Listener>()

export function getToken(): string | null {
  return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY)
}

export function setToken(token: string, remember = false) {
  clearToken(false)
  ;(remember ? localStorage : sessionStorage).setItem(KEY, token)
  listeners.forEach((l) => l(token))
}

export function clearToken(notify = true) {
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
  if (notify) listeners.forEach((l) => l(null))
}

export function onTokenChange(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
