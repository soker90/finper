import { useSyncExternalStore } from 'react'
import useSWR from 'swr'
import axios from 'axios'
import authService from 'services/authService'
import { useTheme } from '@mui/material/styles'
import { WEALTH_CURRENT, WEALTH_HISTORY } from 'constants/api-paths'
import type { HistoryRange, WealthSnapshot } from '../wealth.types'
import { getAssetBreakdown, getChartAssets, getNetWorthChange, getTrendSnapshots, getUniqueSnapshots, getWealthLiabilities, getWealthTrend } from '../wealth.utils'

export const useWealthData = (historyRange: HistoryRange) => {
  const theme = useTheme()
  // The username remains stable across JWT refreshes and changes on account switches.
  const sessionIdentity = useSyncExternalStore(
    authService.subscribeToSession,
    authService.getSessionIdentity,
    () => null
  )

  const currentKey = sessionIdentity ? [WEALTH_CURRENT, sessionIdentity] as const : null
  const historyKey = sessionIdentity ? [WEALTH_HISTORY, sessionIdentity] as const : null
  const fetchWealth = async ([url, expectedIdentity]: readonly [string, string]) => {
    if (authService.getSessionIdentity() !== expectedIdentity) {
      throw new axios.CanceledError('Discarded wealth request from an outdated session')
    }

    const { data } = await axios.get(url)

    if (authService.getSessionIdentity() !== expectedIdentity) {
      throw new axios.CanceledError('Discarded wealth response from an outdated session')
    }

    return data
  }
  const { data: fetchedCurrent, error, isLoading, mutate } = useSWR<WealthSnapshot>(currentKey, fetchWealth)
  const { data: history = [], error: historyError, isLoading: historyLoading, mutate: mutateHistory } = useSWR<WealthSnapshot[]>(historyKey, fetchWealth)
  const persistedCurrent = history.find(snapshot => snapshot.periodKey === fetchedCurrent?.periodKey && !snapshot.id.startsWith('pending-'))
  const current = persistedCurrent ?? fetchedCurrent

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

  const snapshots = current ? getUniqueSnapshots(history, current) : []
  const previousSnapshot = snapshots.length > 1 ? snapshots[snapshots.length - 2] : undefined
  const netWorthChange = current
    ? getNetWorthChange(current, previousSnapshot)
    : { amount: null, percentage: null }
  const trend = getWealthTrend(getTrendSnapshots(snapshots, historyRange))
  const assetBreakdown = current ? getAssetBreakdown(current, assetColors) : []
  const chartAssets = getChartAssets(assetBreakdown)
  const liabilities = current
    ? getWealthLiabilities(current, [
      theme.palette.error.light,
      theme.palette.error.main,
      theme.palette.error.dark
    ])
    : []

  return {
    current,
    error,
    isLoading,
    historyLoading,
    historyError,
    mutateHistory,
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
