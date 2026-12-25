import type { WealthSnapshot, HistoryRange, WealthChartAsset, WealthTrendPoint, WealthAssetBreakdown } from './wealth.types'

const SNAPSHOT_DATE_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const HISTORY_LIMITS: Record<Exclude<HistoryRange, 'all'>, number> = {
  '6m': 6,
  '1y': 12,
  '3y': 36
}

export const getUniqueSnapshots = (history: WealthSnapshot[], current: WealthSnapshot) => {
  const snapshotsByPeriod = new Map<string, WealthSnapshot>()

  for (const snapshot of [...history, current]) {
    const existing = snapshotsByPeriod.get(snapshot.periodKey)
    const isPending = snapshot.id.startsWith('pending-')
    const existingIsPending = existing?.id.startsWith('pending-') ?? false

    if (!existing || (existingIsPending && !isPending) || (!isPending && snapshot.id === current.id)) {
      snapshotsByPeriod.set(snapshot.periodKey, snapshot)
    }
  }

  return [...snapshotsByPeriod.values()].sort((first, second) => first.capturedAt - second.capturedAt)
}

export const getNetWorthChange = (current: WealthSnapshot, previous?: WealthSnapshot) => {
  if (current.netWorth === null || previous?.netWorth == null) {
    return { amount: null, percentage: null }
  }

  const amount = current.netWorth - previous.netWorth
  const percentage = previous.netWorth <= 0 ? null : amount / previous.netWorth * 100

  return { amount, percentage }
}

export const getTrendSnapshots = (snapshots: WealthSnapshot[], range: HistoryRange) => {
  if (range === 'all' || snapshots.length === 0) return snapshots

  const [year, month] = snapshots[snapshots.length - 1].periodKey.split('-').map(Number)
  const currentPeriod = year * 12 + month - 1
  const earliestPeriod = currentPeriod - HISTORY_LIMITS[range] + 1

  return snapshots.filter(snapshot => {
    const [snapshotYear, snapshotMonth] = snapshot.periodKey.split('-').map(Number)
    return snapshotYear * 12 + snapshotMonth - 1 >= earliestPeriod
  })
}

export const getWealthTrend = (snapshots: WealthSnapshot[]): WealthTrendPoint[] => (
  snapshots.map(snapshot => ({
    period: snapshot.periodKey,
    netWorth: snapshot.netWorth,
    assets: snapshot.valuationComplete ? snapshot.totalAssets : null,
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
  assets: WealthAssetBreakdown[]
): WealthChartAsset[] => (
  assets
    .filter((asset): asset is WealthAssetBreakdown & { value: number; percentage: number } => (
      asset.value !== null && asset.percentage !== null && asset.value > 0
    ))
)

export const getWealthLiabilities = (snapshot: WealthSnapshot, colors: string[]) => [
  { label: 'Deudas a pagar', value: snapshot.debtsPayable, color: colors[0] },
  { label: 'Préstamos pendientes', value: snapshot.loansPending, color: colors[1] },
  { label: 'Tarjetas pendientes', value: snapshot.creditCardDebt, color: colors[2] }
]

export const formatSnapshotDate = (value: number) => SNAPSHOT_DATE_FORMATTER.format(new Date(value))

export const formatCurrency = (value: number | null, formatEuro: (amount: number) => string) => (
  value === null ? 'No disponible' : formatEuro(value)
)
