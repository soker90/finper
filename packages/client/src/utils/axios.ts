import axios from 'axios'
import { API_HOST, FINPER_TOKEN, FINPER_SESSION_ID } from 'config'
import { isTokenPresent } from 'utils/isTokenPresent'

// ========================================================
// Axios config
// ========================================================
axios.defaults.baseURL = API_HOST

// Read the shared session before each request. Token refreshes do not change its identity.
axios.interceptors.request.use(config => {
  const token = localStorage.getItem(FINPER_TOKEN)
  const sessionId = localStorage.getItem(FINPER_SESSION_ID)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  } else {
    delete config.headers.Authorization
  }

  if (sessionId) {
    config.headers['X-Finper-Session-Id'] = sessionId
  } else {
    delete config.headers['X-Finper-Session-Id']
  }

  return config
})

// Only accept responses from the session that initiated the request.
// A refreshed JWT is valid for that same session and must not cancel concurrent requests.
axios.interceptors.response.use(response => {
  const { token } = response.headers
  const requestSessionId = response.config.headers?.['X-Finper-Session-Id']
  const currentSessionId = localStorage.getItem(FINPER_SESSION_ID)

  if (requestSessionId && requestSessionId !== currentSessionId) {
    return Promise.reject(new axios.CanceledError('Discarded response from an outdated session'))
  }

  if (isTokenPresent(token) && requestSessionId && requestSessionId === currentSessionId) {
    localStorage.setItem(FINPER_TOKEN, token)
    axios.defaults.headers.common.Authorization = `Bearer ${token}`
  }

  return response
})
