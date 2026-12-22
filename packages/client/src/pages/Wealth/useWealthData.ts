import useSWR from 'swr'
import { useTheme } from '@mui/material/styles'
import { WEALTH_CURRENT, WEALTH_HISTORY } from 'constants/api-paths'
import { format } from 'utils'
import type { HistoryRange, WealthSnapshot } from './wealth.types'
import { getChartAssets, getNetWorthChange, getTrendSnapshots, getUniqueSnapshots, getWealthLiabilities, getWealthTrend } from './wealth.utils'

export const useWealthData = (historyRange: HistoryRange) => {
  const theme = useTheme()
  const { data: current, error, isLoading, mutate } = useSWR<WealthSnapshot>(WEALTH_CURRENT)
  const { data: history = [], isLoading: historyLoading } = useSWR<WealthSnapshot[]>(WEALTH_HISTORY)

  const assetColors = [
    theme.palette.primary.main,
    theme.palette.success.main,
    theme.palette.info.main,
    theme.palette.warning.main,
    theme.palette.secondary.main
  ]
  const chartColors = {
    primary: theme.palette.primary.main,
    success: theme.palette.success.main,
    error: theme.palette.error.main,
    divider: theme.palette.divider,
    text: theme.palette.text.secondary,
    background: theme.palette.background.paper
  }

  if (!current) {
    return { current, error, isLoading, historyLoading, mutate, chartColors, assetColors }
  }

  const snapshots = getUniqueSnapshots(history, current)
  const previousSnapshot = snapshots.length > 1 ? snapshots[snapshots.length - 2] : undefined
  const netWorthChange = getNetWorthChange(current, previousSnapshot)
  const trendSnapshots = getTrendSnapshots(snapshots, historyRange)

  return {
    current,
    error,
    isLoading,
    historyLoading,
    mutate,
    chartColors,
    assetColors,
    snapshots,
    chartAssets: getChartAssets(current, assetColors),
    liabilities: getWealthLiabilities(current, [
      theme.palette.error.light,
      theme.palette.error.main,
      theme.palette.error.dark
    ]),
    netWorthChange,
    trend: getWealthTrend(trendSnapshots)
  }
}
