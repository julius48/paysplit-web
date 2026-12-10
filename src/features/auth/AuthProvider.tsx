import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler } from '../../lib/api'
import { clearToken, getToken, onTokenChange, setToken } from '../../lib/session'

interface AuthContextValue {
  token: string | null
  signIn: (token: string, remember?: boolean) => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

/** Pulls the bearer token out of an auth response, whatever the field is called. */
export function extractToken(res: unknown): string | null {
  const r = (res ?? {}) as Record<string, unknown>
  const d = (r.data ?? r) as Record<string, unknown>
  const t = d.accessToken ?? d.access_token ?? d.token ?? (d.tokens as Record<string, unknown> | undefined)?.accessToken
  return typeof t === 'string' ? t : null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => getToken())
  const qc = useQueryClient()

  useEffect(() => onTokenChange(setTokenState), [])
  useEffect(() => {
    // Any 401 on an authenticated call: wipe cached user data (no stale PII left in memory).
    setUnauthorizedHandler(() => qc.clear())
  }, [qc])

  const signIn = useCallback((t: string, remember?: boolean) => setToken(t, remember), [])

  const signOut = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // Logging out locally is what matters; the server call is best-effort.
    }
    clearToken()
    qc.clear()
  }, [qc])

  const value = useMemo(() => ({ token, signIn, signOut }), [token, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
