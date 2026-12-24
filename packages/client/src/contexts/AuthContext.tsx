import { createContext, useEffect, useState, type ReactNode } from 'react'
import { mutate } from 'swr'
import { FINPER_TOKEN } from 'config'
import authService from 'services/authService'

export type AuthContextParams = {
  hasToken: () => boolean;
  setAccessToken: (accessToken: string) => void;
  handleLogout: () => void;
}

const defaultParams: AuthContextParams = {
  hasToken: () => false,
  setAccessToken: () => {},
  handleLogout: () => {}
}

const AuthContext = createContext<AuthContextParams>(defaultParams)

export default AuthContext

type ProviderProps = {
  children: ReactNode;
}

export const AuthProvider = ({ children }: ProviderProps) => {
  const [token, setToken] = useState<string | undefined>(() => localStorage.getItem(FINPER_TOKEN) ?? undefined)

  useEffect(() => {
    const syncSession = (event: StorageEvent) => {
      if (event.key !== FINPER_TOKEN) return

      setToken(event.newValue ?? undefined)
    }

    window.addEventListener('storage', syncSession)
    return () => window.removeEventListener('storage', syncSession)
  }, [])

  const handleLogout = () => {
    authService.logout()
    setToken(undefined)
    mutate(() => true, undefined, { revalidate: false }).catch(() => {})
  }

  const setAccessToken = (accessToken: string) => {
    setToken(accessToken)
  }

  const hasToken = (): boolean => Boolean(token)

  return (
    <AuthContext.Provider value={{ hasToken, setAccessToken, handleLogout }}>
      {children}
    </AuthContext.Provider>
  )
}
