import { useState } from 'react'
import { Alert, Button, Grid, Stack, Typography } from '@mui/material'
import { LoadingList } from 'components'
import { useWealthData } from './hooks/useWealthData'
import { formatSnapshotDate } from './wealth.utils'
import type { HistoryRange } from './wealth.types'
import { AssetComposition, LiabilitiesSummary, WealthEvolution, WealthHistory, WealthNetWorthCard } from './components'

const Wealth = () => {
  const [historyRange, setHistoryRange] = useState<HistoryRange>('1y')
  const { current, error, isLoading, mutate, historyLoading, historyError, mutateHistory, chartColors, snapshots, assetBreakdown, chartAssets, liabilities, netWorthChange, trend } = useWealthData(historyRange)

  if (isLoading) return <LoadingList />
  if (error || !current) {
    return (
      <Alert severity='error' action={<Button size='small' onClick={() => mutate()}>Reintentar</Button>}>
        No se ha podido cargar el patrimonio.
      </Alert>
    )
  }

  return (
    <Stack spacing={3}>
      <Stack spacing={0.5}>
        <Typography variant='h4'>Patrimonio</Typography>
        <Typography variant='body2' color='text.secondary'>
          Fotografía de {current.periodKey} · Capturada el {formatSnapshotDate(current.capturedAt)}
        </Typography>
      </Stack>

      {!current.valuationComplete && (
        <Alert severity='warning'>
          No se puede calcular una valoración completa en euros con todas las posiciones actuales. El patrimonio neto no se muestra para evitar sumar importes en divisas distintas.
        </Alert>
      )}

      <WealthNetWorthCard snapshot={current} change={netWorthChange} />

      <Grid container spacing={2}>
        <AssetComposition assets={assetBreakdown} chartAssets={chartAssets} totalAssets={current.totalAssets} colors={chartColors} />
        <LiabilitiesSummary total={current.totalLiabilities} liabilities={liabilities} colors={chartColors} />
      </Grid>

      <WealthEvolution range={historyRange} onRangeChange={setHistoryRange} loading={historyLoading} error={historyError} onRetry={() => mutateHistory()} trend={trend} colors={chartColors} />

      <WealthHistory snapshots={snapshots} loading={historyLoading} error={historyError} onRetry={() => mutateHistory()} />
    </Stack>
  )
}

export default Wealth
