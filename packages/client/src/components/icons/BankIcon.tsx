import { FC, Fragment, lazy } from 'react'
import gourmet from 'assets/img/banks/up_spain.png'

const amazon = lazy(() => import('./AmazonIcon'))
const openbank = lazy(() => import('./OpenBankIcon'))
const unicaja = lazy(() => import('./UnicajaIcon'))
const efectivo = lazy(() => import('./MoneyIcon'))
const n26 = lazy(() => import('./N26Icon'))
const imagin = lazy(() => import('./ImaginIcon'))
const waylet = lazy(() => import('./WayletIcon'))
const revolut = lazy(() => import('./RevolutIcon'))
const tradeRepublic = lazy(() => import('./TradeRepublicIcon'))
const bankinter = lazy(() => import('./BankinterIcon'))
const bbva = lazy(() => import('./BBVAIcon'))
const sabadell = lazy(() => import('./SabadellIcon'))
const paypal = lazy(() => import('./PaypalIcon'))
const eci = lazy(() => import('./EciIcon'))
const santander = lazy(() => import('./SantanderIcon'))

type BankIconsProps = {
  name: string
  className?: string
  width?: number
  height?: number
}

const Icons: Record<string, FC<any>> = {
  openbank,
  unicaja,
  efectivo,
  n26,
  imagin,
  amazon,
  waylet,
  gourmet: (props) => <img src={gourmet} alt='goutmet' {...props} />,
  revolut,
  tradeRepublic,
  bankinter,
  bbva,
  sabadell,
  paypal,
  eci,
  santander
}

export const BANK_KEYS = Object.keys(Icons)

const BankIcon: FC<BankIconsProps> = ({ name, ...props }) => {
  const Icon = Icons[name?.toLowerCase()] || Fragment
  if (!name) return null
  return <Icon {...props} />
}

export default BankIcon
