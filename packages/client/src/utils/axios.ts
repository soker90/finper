import axios from 'axios'
import { API_HOST, FINPER_TOKEN } from 'config'
import { isTokenPresent } from 'utils/isTokenPresent'

// ========================================================
// Axios config
// ========================================================
axios.defaults.baseURL = API_HOST

// Only accept a refreshed token when the response belongs to the session
// that initiated the request. A late response from a previous session must
// never overwrite credentials established by a subsequent login.
axios.interceptors.response.use(
  response => {
    const { token } = response.headers
    const requestAuthorization = response.config.headers?.Authorization
    const currentToken = localStorage.getItem(FINPER_TOKEN)
    const requestToken = typeof requestAuthorization === 'string'
      ? requestAuthorization.replace(/^Bearer\s+/i, '')
      : null

    if (
      isTokenPresent(token) &&
      isTokenPresent(requestToken) &&
      requestToken === currentToken
    ) {
      localStorage.setItem(FINPER_TOKEN, token)
      axios.defaults.headers.common.Authorization = `Bearer ${token}`
    }

    return response
  }
)
