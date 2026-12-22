import { useMemo } from 'react'
import useSWR from 'swr'
import { useTheme } from '@mui/material/styles'
import { WEALTH_CURRENT, WEALTH_HISTORY } from 'constants/api-paths'
import type { HistoryRange, WealthSnapshot } from './wealth.types'
import { getAssetBreakdown, getChartAssets, getNetWorthChange, getTrendSnapshots, getUniqueSnapshots, getWealthLiabilities, getWealthTrend } from './wealth.utils'

export const useWealthData = (historyRange: HistoryRange) => {
  const theme = useTheme()
  const { data: current, error, isLoading, mutate } = useSWR<WealthSnapshot>(WEALTH_CURRENT)
  const { data: history = [], isLoading: historyLoading } = useSWR<WealthSnapshot[]>(WEALTH_HISTORY)

  const assetColors = useMemo(() => [
    theme.palette.primary.main,
    theme.palette.success.main,
    theme.palette.info.main,
    theme.palette.warning.main,
    theme.palette.secondary.main
  ], [theme.palette])

  const chartColors = useMemo(() => ({
    primary: theme.palette.primary.main,
    success: theme.palette.success.main,
    error: theme.palette.error.main,
    divider: theme.palette.divider,
    text: theme.palette.text.secondary,
    background: theme.palette.background.paper
  }), [theme.palette])

  const snapshots = useMemo(
    () => (
      current ? getUniqueSnapshots(history, current) : []
    ),
    [current, history]
  )
  const previousSnapshot = snapshots.length > 1 ? snapshots[snapshots.length - 2] : undefined
  const netWorthChange = useMemo(
    () => (
      current ? getNetWorthChange(current, previousSnapshot) : { amount: null, percentage: null }
    ),
    [current, previousSnapshot]
  )
  const trend = useMemo(
    () => getWealthTrend(getTrendSnapshots(snapshots, historyRange)),
    [snapshots, historyRange]
  )
  const assetBreakdown = useMemo(
    () => (
      current ? getAssetBreakdown(current, assetColors) : []
    ),
    [current, assetColors]
  )
  const chartAssets = useMemo(() => getChartAssets(assetBreakdown), [assetBreakdown])
  const liabilities = useMemo(
    () => (
      current ? getWealthLiabilities(current, [
        theme.palette.error.light,
        theme.palette.error.main,
        theme.palette.error.dark
      ]) : []
    ),
    [current, theme.palette]
  )

  return {
    current,
    error,
    isLoading,
    historyLoading,
    mutate,
    chartColors,
    assetColors,
    snapshots,
    assetBreakdown,
    chartAssets,
    liabilities,
    netWorthChange,
    trend
  }
}
