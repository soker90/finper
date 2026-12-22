import type { WealthSnapshot, HistoryRange, WealthChartAsset, WealthTrendPoint, WealthAssetBreakdown } from './wealth.types'

const HISTORY_LIMITS: Record<Exclude<HistoryRange, 'all'>, number> = {
  '6m': 6,
  '1y': 12,
  '3y': 36
}

export const getUniqueSnapshots = (history: WealthSnapshot[], current: WealthSnapshot) => {
  const snapshots = [...new Map([...history, current].map(snapshot => [snapshot.id, snapshot])).values()]
  return snapshots.sort((first, second) => first.capturedAt - second.capturedAt)
}

export const getNetWorthChange = (current: WealthSnapshot, previous?: WealthSnapshot) => {
  if (current.netWorth === null || previous?.netWorth == null) {
    return { amount: null, percentage: null }
  }

  const amount = current.netWorth - previous.netWorth
  const percentage = previous.netWorth === 0 ? null : amount / previous.netWorth * 100

  return { amount, percentage }
}

export const getTrendSnapshots = (snapshots: WealthSnapshot[], range: HistoryRange) => (
  range === 'all' ? snapshots : snapshots.slice(-HISTORY_LIMITS[range])
)

export const getWealthTrend = (snapshots: WealthSnapshot[]): WealthTrendPoint[] => (
  snapshots.map(snapshot => ({
    period: snapshot.periodKey,
    netWorth: snapshot.netWorth,
    assets: snapshot.totalAssets,
    liabilities: snapshot.totalLiabilities
  }))
)


export const getAssetBreakdown = (snapshot: WealthSnapshot, colors: string[]): WealthAssetBreakdown[] => {
  const assets = [
    { label: 'Liquidez', value: snapshot.liquidity },
    { label: 'Inversiones', value: snapshot.investmentValue },
    { label: 'Planes de pensiones', value: snapshot.pensionValue },
    { label: 'Acciones', value: snapshot.stocksValue },
    { label: 'Deudas a cobrar', value: snapshot.receivables }
  ]

  return assets.map((asset, index) => ({
    ...asset,
    color: colors[index],
    percentage: asset.value === null || snapshot.totalAssets <= 0
      ? null
      : asset.value / snapshot.totalAssets * 100
  }))
}

export const getChartAssets = (
  snapshot: WealthSnapshot,
  colors: string[]
): WealthChartAsset[] => {
  const assets = [
    { label: 'Liquidez', value: snapshot.liquidity },
    { label: 'Inversiones', value: snapshot.investmentValue },
    { label: 'Planes de pensiones', value: snapshot.pensionValue },
    { label: 'Acciones', value: snapshot.stocksValue },
    { label: 'Deudas a cobrar', value: snapshot.receivables }
  ]

  return assets
    .map((asset, index) => ({
      ...asset,
      color: colors[index],
      percentage: asset.value === null || snapshot.totalAssets <= 0
        ? 0
        : asset.value / snapshot.totalAssets * 100
    }))
    .filter((asset): asset is WealthChartAsset => asset.value !== null && asset.value > 0)
}

export const getWealthLiabilities = (snapshot: WealthSnapshot, colors: string[]) => [
  { label: 'Deudas a pagar', value: snapshot.debtsPayable, color: colors[0] },
  { label: 'Préstamos pendientes', value: snapshot.loansPending, color: colors[1] },
  { label: 'Tarjetas pendientes', value: snapshot.creditCardDebt, color: colors[2] }
]

export const formatSnapshotDate = (value: number) => (
  new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
)

export const formatCurrency = (value: number | null, formatEuro: (amount: number) => string) => (
  value === null ? 'No disponible' : formatEuro(value)
)
