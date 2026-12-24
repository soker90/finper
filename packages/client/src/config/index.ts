const config = {
  defaultPath: '/dashboard/default',
  fontFamily: '\'Public Sans\', sans-serif',
  i18n: 'es',
  miniDrawer: false,
  container: true,
  mode: 'light',
  presetColor: 'default',
  themeDirection: 'ltr'
}

export default config
export const drawerWidth = 260
export const API_HOST = import.meta.env.VITE_API_HOST || '/api/'
export const FINPER_TOKEN = 'FINPER_TOKEN'
export const FINPER_SESSION_ID = 'FINPER_SESSION_ID'
export const FINPER_HAS_PASSKEY = 'FINPER_HAS_PASSKEY'
export const FINPER_LAST_USERNAME = 'FINPER_LAST_USERNAME'
