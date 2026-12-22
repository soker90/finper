import { useState } from 'react'
import { Alert, Button, Stack, Typography } from '@mui/material'
import { LoadingList } from 'components'
import { useWealthData } from './useWealthData'
import { formatSnapshotDate } from './wealth.utils'
import type { HistoryRange } from './wealth.types'
import WealthNetWorthCard from './WealthNetWorthCard'
import AssetComposition from './AssetComposition'
import LiabilitiesSummary from './LiabilitiesSummary'
import WealthEvolution from './WealthEvolution'
import WealthHistory from './WealthHistory'

const Wealth = () => {
  const [historyRange, setHistoryRange] = useState<HistoryRange>('1y')
  const { current, error, isLoading, mutate, historyLoading, chartColors, snapshots, assetBreakdown, chartAssets, liabilities, netWorthChange, trend } = useWealthData(historyRange)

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
          No se ha podido obtener la cotización de todas las acciones. El patrimonio neto no se muestra para evitar una valoración incompleta.
        </Alert>
      )}

      <WealthNetWorthCard snapshot={current} change={netWorthChange} />

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <AssetComposition assets={assetBreakdown} chartAssets={chartAssets} totalAssets={current.totalAssets} colors={chartColors} />
        <LiabilitiesSummary total={current.totalLiabilities} liabilities={liabilities} colors={chartColors} />
      </Stack>

      <WealthEvolution range={historyRange} onRangeChange={setHistoryRange} loading={historyLoading} trend={trend} colors={chartColors} />

      <WealthHistory snapshots={snapshots} loading={historyLoading} />
    </Stack>
  )
}

export default Wealth
