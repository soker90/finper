import { jwtDecode } from 'jwt-decode'
import axios from 'axios'
import { FINPER_TOKEN, FINPER_HAS_PASSKEY, FINPER_LAST_USERNAME } from 'config'
import { isTokenPresent } from 'utils/isTokenPresent'
import { registerPasskey as startPasskeyRegistration, authenticateWithPasskey } from 'utils/webauthn'

const decodeToken = (accessToken: string): { exp?: number } | null => {
  try {
    return jwtDecode(accessToken)
  } catch {
    return null
  }
}

const SESSION_ID = 'FINPER_SESSION_ID'

const createSessionId = (): string => crypto.randomUUID()

const clearStoredSession = () => {
  localStorage.removeItem(SESSION_ID)
  localStorage.removeItem(FINPER_TOKEN)
  delete axios.defaults.headers.common.Authorization
}

class AuthService {
  setAxiosInterceptors = ({ onLogout }: { onLogout: () => void }) => {
    axios.interceptors.response.use(
      response => response,
      error => {
        if (error.response?.status === 401) {
          const requestAuthorization = error.config?.headers?.Authorization
          const requestToken = typeof requestAuthorization === 'string'
            ? requestAuthorization.replace(/^Bearer\s+/i, '')
            : null
          const currentToken = this.getAccessToken()

          // An old request must not log out a newer session.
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
      if (!this.getSessionId()) localStorage.setItem(SESSION_ID, createSessionId())
      this.setSession(accessToken)
    } else {
      this.setSession(null)
    }
  }

  loginWithUsernameAndPassword = (username: string, password: string) => new Promise<string>((resolve, reject) => {
    axios.post('/auth/login', { username, password })
      .then(({ data }) => {
        if (data.token) {
          this.startSession(data.token)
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
            this.startSession(data.token)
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
    const sessionId = this.getSessionId()
    const requestToken = this.getAccessToken()

    if (!sessionId || !requestToken) {
      reject(new Error('No active session'))
      return
    }

    axios.get('/auth/me')
      .then(({ headers }) => {
        if (this.getSessionId() !== sessionId) {
          reject(new Error('Authentication response belongs to an expired session'))
          return
        }

        const currentToken = this.getAccessToken()
        if (isTokenPresent(headers.token) && requestToken === currentToken) {
          this.setSession(headers.token)
          resolve(headers.token)
        } else if (currentToken) {
          resolve(currentToken)
        } else {
          reject(new Error('No token available'))
        }
      })
      .catch(error => {
        reject(error?.response?.data || error)
      })
  })

  logout = () => {
    this.setSession(null)
  }

  startSession = (accessToken: string) => {
    localStorage.setItem(SESSION_ID, createSessionId())
    this.setSession(accessToken)
  }

  getSessionId = (): string | null => localStorage.getItem(SESSION_ID)

  setSession = (accessToken: string | null) => {
    if (isTokenPresent(accessToken)) {
      localStorage.setItem(FINPER_TOKEN, accessToken)
    } else {
      clearStoredSession()
    }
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
