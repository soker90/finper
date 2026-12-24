import axios from 'axios'
import { API_HOST, FINPER_TOKEN } from 'config'
import { isTokenPresent } from 'utils/isTokenPresent'

// ========================================================
// Axios config
// ========================================================
axios.defaults.baseURL = API_HOST

const getRequestToken = (headers: typeof axios.defaults.headers.common): string | undefined => {
  const authorization = headers.Authorization
  return typeof authorization === 'string' ? authorization.replace(/^Bearer\s+/i, '') : undefined
}

axios.interceptors.request.use(config => {
  const token = localStorage.getItem(FINPER_TOKEN)

  if (isTokenPresent(token)) {
    config.headers.Authorization = `Bearer ${token}`
  } else {
    delete config.headers.Authorization
  }

  return config
})

axios.interceptors.response.use(response => {
  const { token } = response.headers
  const requestToken = getRequestToken(response.config.headers as typeof axios.defaults.headers.common)
  const currentToken = localStorage.getItem(FINPER_TOKEN)

  // A response may rotate the JWT only while it still belongs to the active session.
  // Concurrent responses carrying an older token must not overwrite a newer one.
  if (
    isTokenPresent(token) &&
    requestToken &&
    requestToken === currentToken
  ) {
    localStorage.setItem(FINPER_TOKEN, token)
  }

  return response
})
