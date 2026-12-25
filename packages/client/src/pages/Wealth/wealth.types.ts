export interface WealthSnapshot {
  id: string
  periodKey: string
  capturedAt: number
  liquidity: number
  investmentValue: number
  investmentCapital: number
  investmentPendingReturns: number
  pensionValue: number
  stocksValue: number | null
  receivables: number
  debtsPayable: number
  loansPending: number
  creditCardDebt: number
  totalAssets: number
  totalLiabilities: number
  netWorth: number | null
  valuationComplete: boolean
  breakdown?: string
}

export type HistoryRange = '6m' | '1y' | '3y' | 'all'

export interface WealthChartAsset {
  label: string
  value: number
  color: string
  percentage: number
}

export interface WealthLiability {
  label: string
  value: number
  color: string
}

export interface WealthChartColors {
  primary: string
  success: string
  error: string
  divider: string
  text: string
  background: string
}

export interface WealthTrendPoint {
  period: string
  netWorth: number | null
  assets: number | null
  liabilities: number
}

export interface WealthAssetBreakdown {
  label: string
  value: number | null
  color: string
  percentage: number | null
}
