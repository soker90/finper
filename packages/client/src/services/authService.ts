import { jwtDecode } from 'jwt-decode'
import axios from 'axios'
import { FINPER_TOKEN, FINPER_SESSION_ID, FINPER_HAS_PASSKEY, FINPER_LAST_USERNAME } from 'config'
import { isTokenPresent } from 'utils/isTokenPresent'
import { registerPasskey as startPasskeyRegistration, authenticateWithPasskey } from 'utils/webauthn'

const decodeToken = (accessToken: string): { exp?: number; username?: string } | null => {
  try {
    return jwtDecode(accessToken)
  } catch {
    return null
  }
}

const SESSION_CHANGE_EVENT = 'finper:session-change'

const clearStoredSession = () => {
  localStorage.removeItem(FINPER_TOKEN)
  localStorage.removeItem(FINPER_SESSION_ID)
  delete axios.defaults.headers.common.Authorization
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT))
}

class AuthService {
  setAxiosInterceptors = ({ onLogout }: { onLogout: () => void }) => {
    axios.interceptors.response.use(
      response => response,
      error => {
        if (error.response && error.response.status === 401) {
          const requestAuthorization = error.config?.headers?.Authorization
          const requestToken = typeof requestAuthorization === 'string'
            ? requestAuthorization.replace(/^Bearer /i, '')
            : null
          const currentToken = localStorage.getItem(FINPER_TOKEN)

          // A delayed 401 from an older tab/session must not clear newer credentials.
          if (requestToken && requestToken === currentToken) {
            this.setSession(null)
            onLogout()
          }
        }

        return Promise.reject(error)
      }
    )
  }

  handleAuthentication = (): void => {
    const accessToken = this.getAccessToken()

    if (!accessToken) {
      this.setSession(null)
      return
    }

    if (this.isValidToken(accessToken)) {
      this.setSession(accessToken)
    } else {
      this.setSession(null)
    }
  }

  loginWithUsernameAndPassword = (username: string, password: string) => new Promise<string>((resolve, reject) => {
    axios.post('/auth/login', { username, password })
      .then(({ data }) => {
        if (data.token) {
          this.setSession(data.token, true)
          localStorage.setItem(FINPER_LAST_USERNAME, username)
          resolve(data.token)
        } else reject(data.error)
      })
      .catch(error => {
        reject(error?.response?.data || error)
      })
  })

  registerPasskey = (deviceLabel?: string): Promise<void> => new Promise((resolve, reject) => {
    axios.post('/auth/webauthn/registration-options', {})
      .then(({ data }) => startPasskeyRegistration(data.options)
        .then(response => axios.post('/auth/webauthn/registration-verify', {
          response,
          challengeToken: data.challengeToken,
          deviceLabel
        }))
        .then(() => resolve()))
      .catch(error => {
        reject(error?.response?.data || error)
      })
  })

  loginWithPasskey = (username: string): Promise<string> => new Promise((resolve, reject) => {
    axios.post('/auth/webauthn/authentication-options', { username })
      .then(({ data }) => authenticateWithPasskey(data.options)
        .then(response => axios.post('/auth/webauthn/authentication-verify', {
          response,
          challengeToken: data.challengeToken
        }))
        .then(({ data }) => {
          if (data.token) {
            this.setSession(data.token, true)
            localStorage.setItem(FINPER_LAST_USERNAME, username)
            resolve(data.token)
          } else reject(data.error)
        }))
      .catch(error => {
        reject(error?.response?.data || error)
      })
  })

  hasPasskey = (): boolean => localStorage.getItem(FINPER_HAS_PASSKEY) === 'true'

  getLastUsername = (): string | null => localStorage.getItem(FINPER_LAST_USERNAME)

  rememberPasskeyDevice = (username: string): void => {
    localStorage.setItem(FINPER_HAS_PASSKEY, 'true')
    localStorage.setItem(FINPER_LAST_USERNAME, username)
  }

  forgetPasskeyDevice = (): void => {
    localStorage.removeItem(FINPER_HAS_PASSKEY)
  }

  loginInWithToken = (): Promise<string> => new Promise((resolve, reject) => {
    const requestToken = this.getAccessToken()
    const requestSessionId = localStorage.getItem(FINPER_SESSION_ID)
    if (!requestToken || !requestSessionId) {
      reject(new Error('No token available'))
      return
    }

    axios.get('/auth/me')
      .then(({ headers }) => {
        const currentToken = this.getAccessToken()
        const currentSessionId = localStorage.getItem(FINPER_SESSION_ID)
        if (currentSessionId !== requestSessionId || !currentToken) {
          reject(new axios.CanceledError('Discarded authentication response from an outdated session'))
          return
        }

        // Axios has already stored any refreshed token for this same session.
        resolve(currentToken)
      })
      .catch(error => {
        reject(error?.response?.data || error)
      })
  })

  logout = () => {
    this.setSession(null)
  }

  setSession = (accessToken: string | null, startNewSession = false) => {
    if (isTokenPresent(accessToken)) {
      const currentToken = localStorage.getItem(FINPER_TOKEN)
      localStorage.setItem(FINPER_TOKEN, accessToken)
      if (startNewSession || !localStorage.getItem(FINPER_SESSION_ID) || currentToken !== accessToken) {
        localStorage.setItem(FINPER_SESSION_ID, crypto.randomUUID())
      }
      axios.defaults.headers.common.Authorization = `Bearer ${accessToken}`
      window.dispatchEvent(new Event(SESSION_CHANGE_EVENT))
    } else {
      clearStoredSession()
    }
  }

  subscribeToSession = (callback: () => void): (() => void) => {
    window.addEventListener(SESSION_CHANGE_EVENT, callback)
    window.addEventListener('storage', callback)
    return () => {
      window.removeEventListener(SESSION_CHANGE_EVENT, callback)
      window.removeEventListener('storage', callback)
    }
  }

  getSessionIdentity = (): string | null => {
    const accessToken = localStorage.getItem(FINPER_TOKEN)
    if (!isTokenPresent(accessToken)) return null
    return localStorage.getItem(FINPER_SESSION_ID)
  }

  getAccessToken = (): string | null => {
    const storedToken = localStorage.getItem(FINPER_TOKEN)
    if (!isTokenPresent(storedToken)) {
      clearStoredSession()
      return null
    }
    return storedToken
  }

  isValidToken = (accessToken: string | null): boolean => {
    if (!isTokenPresent(accessToken)) return false

    const decodedToken = decodeToken(accessToken)
    if (!decodedToken || typeof decodedToken.exp !== 'number') return false

    const currentTimeInSeconds = Date.now() / 1000
    return decodedToken.exp > currentTimeInSeconds
  }

  isAuthenticated = (): boolean => {
    const accessToken = this.getAccessToken()
    return Boolean(accessToken && this.isValidToken(accessToken))
  }
}

const authService = new AuthService()

export default authService
