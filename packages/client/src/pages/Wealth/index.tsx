import { lazy, Suspense, useState } from 'react'
import useSWR from 'swr'
import { Alert, Box, Button, Chip, Divider, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { MainCard, LoadingList } from 'components'
import { WEALTH_CURRENT, WEALTH_HISTORY } from 'constants/api-paths'
import { format } from 'utils'

const WealthCharts = lazy(() => import('./WealthCharts'))

interface WealthSnapshot {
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

type HistoryRange = '6m' | '1y' | '3y' | 'all'

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const currency = (value: number | null) => value === null ? 'No disponible' : format.euro(value)
const dateTime = (value: number) => dateTimeFormatter.format(new Date(value))

const Wealth = () => {
  const theme = useTheme()
  const [historyRange, setHistoryRange] = useState<HistoryRange>('1y')
  const [showHistory, setShowHistory] = useState(false)
  const { data: current, error, isLoading, mutate } = useSWR<WealthSnapshot>(WEALTH_CURRENT)
  const { data: history = [], isLoading: historyLoading } = useSWR<WealthSnapshot[]>(WEALTH_HISTORY)

  if (isLoading) return <LoadingList />
  if (error || !current) {
    return (
      <Alert severity='error' action={<Button size='small' onClick={() => mutate()}>Reintentar</Button>}>
        No se ha podido cargar el patrimonio.
      </Alert>
    )
  }

  const assetColors = [
    theme.palette.primary.main,
    theme.palette.success.main,
    theme.palette.info.main,
    theme.palette.warning.main,
    theme.palette.secondary.main
  ]
  const assets = [
    { label: 'Liquidez', value: current.liquidity },
    { label: 'Inversiones', value: current.investmentValue },
    { label: 'Planes de pensiones', value: current.pensionValue },
    { label: 'Acciones', value: current.stocksValue },
    { label: 'Deudas a cobrar', value: current.receivables }
  ]
  const chartAssets = assets
    .map((item, index) => ({
      ...item,
      color: assetColors[index],
      percentage: item.value === null || current.totalAssets <= 0 ? 0 : item.value / current.totalAssets * 100
    }))
    .filter((item): item is { label: string; value: number; color: string; percentage: number } => item.value !== null && item.value > 0)

  const liabilities = [
    { label: 'Deudas a pagar', value: current.debtsPayable, color: theme.palette.error.light },
    { label: 'Préstamos pendientes', value: current.loansPending, color: theme.palette.error.main },
    { label: 'Tarjetas pendientes', value: current.creditCardDebt, color: theme.palette.error.dark }
  ]
  const snapshots = [...new Map([...history, current].map(snapshot => [snapshot.id, snapshot])).values()]
    .sort((a, b) => a.capturedAt - b.capturedAt)
  const previousSnapshot = snapshots.length > 1 ? snapshots[snapshots.length - 2] : undefined
  const netWorthChange = current.netWorth !== null && previousSnapshot?.netWorth !== null && previousSnapshot?.netWorth !== undefined
    ? current.netWorth - previousSnapshot.netWorth
    : null
  const netWorthChangePercentage = netWorthChange !== null && previousSnapshot?.netWorth
    ? netWorthChange / previousSnapshot.netWorth * 100
    : null
  const trendSnapshots = historyRange === 'all'
    ? snapshots
    : snapshots.slice(-({ '6m': 6, '1y': 12, '3y': 36 }[historyRange]))
  const trend = trendSnapshots.map(snapshot => ({
    period: snapshot.periodKey,
    netWorth: snapshot.netWorth,
    assets: snapshot.totalAssets,
    liabilities: snapshot.totalLiabilities
  }))
  const chartColors = {
    primary: theme.palette.primary.main,
    success: theme.palette.success.main,
    error: theme.palette.error.main,
    divider: theme.palette.divider,
    text: theme.palette.text.secondary,
    background: theme.palette.background.paper
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }} spacing={1}>
        <Stack spacing={0.5}>
          <Typography variant='h4'>Patrimonio</Typography>
          <Typography variant='body2' color='text.secondary'>
            Fotografía de {current.periodKey} · Capturada el {dateTime(current.capturedAt)}
          </Typography>
        </Stack>
      </Stack>

      {!current.valuationComplete && (
        <Alert severity='warning'>
          No se ha podido obtener la cotización de todas las acciones. El patrimonio neto no se muestra para evitar una valoración incompleta.
        </Alert>
      )}

      <MainCard
        title='Patrimonio neto'
        secondary={(
          <Chip
            label={current.valuationComplete ? 'Valoración completa' : 'Valoración parcial'}
            color={current.valuationComplete ? 'success' : 'warning'}
            variant='outlined'
            size='small'
          />
        )}
        contentSX={{ p: { xs: 2.5, sm: 3 } }}
      >
        <Stack spacing={2.5}>
          <Box>
            <Typography
              variant='h3'
              sx={{
                fontWeight: 700,
                letterSpacing: '-0.035em',
                overflowWrap: 'anywhere',
                fontSize: { xs: '2rem', sm: '2.6rem' }
              }}
            >
              {currency(current.netWorth)}
            </Typography>
            {netWorthChange !== null && (
              <Stack direction='row' spacing={1} sx={{ alignItems: 'center', mt: 1, flexWrap: 'wrap' }}>
                <Chip
                  size='small'
                  label={`${netWorthChange > 0 ? '+' : ''}${format.euro(netWorthChange)}`}
                  color={netWorthChange > 0 ? 'success' : netWorthChange < 0 ? 'error' : 'default'}
                  variant='outlined'
                />
                {netWorthChangePercentage !== null && (
                  <Typography variant='body2' color='text.secondary'>
                    {netWorthChangePercentage > 0 ? '+' : ''}{netWorthChangePercentage.toFixed(1)} % frente a la captura anterior
                  </Typography>
                )}
              </Stack>
            )}
          </Box>
          <Divider />
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant='body2' color='text.secondary'>Activos</Typography>
              <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(current.totalAssets)}</Typography>
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <Typography variant='body2' color='text.secondary'>Pasivos</Typography>
              <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(current.totalLiabilities)}</Typography>
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <Typography variant='body2' color='text.secondary'>Liquidez disponible</Typography>
              <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(current.liquidity)}</Typography>
            </Grid>
          </Grid>
        </Stack>
      </MainCard>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }} sx={{ minWidth: 0 }}>
          <MainCard title='Composición de activos' contentSX={{ p: { xs: 2, sm: 2.5 } }}>
            <Grid container spacing={2} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
                <Suspense fallback={<Box sx={{ height: 250 }} />}>
                  <WealthCharts mode='assets' assets={chartAssets} totalAssets={current.totalAssets} trend={[]} liabilities={[]} colors={chartColors} />
                </Suspense>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={2}>
                  {assets.map((item, index) => (
                    <Box key={item.label}>
                      <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
                        <Box sx={{ width: 10, height: 10, borderRadius: 0.75, bgcolor: item.value === null ? 'action.disabled' : assetColors[index], flexShrink: 0 }} />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant='body2' color='text.secondary'>{item.label}</Typography>
                          <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>{currency(item.value)}</Typography>
                        </Box>
                        <Typography variant='caption' color='text.secondary'>
                          {item.value === null || current.totalAssets <= 0 ? '—' : `${(item.value / current.totalAssets * 100).toFixed(1)} %`}
                        </Typography>
                      </Stack>
                      <Box sx={{ height: 5, mt: 0.75, borderRadius: 5, bgcolor: 'action.hover', overflow: 'hidden' }}>
                        <Box sx={{ height: '100%', width: `${item.value === null || current.totalAssets <= 0 ? 0 : item.value / current.totalAssets * 100}%`, bgcolor: item.value === null ? 'action.disabled' : assetColors[index], borderRadius: 5 }} />
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Grid>
            </Grid>
          </MainCard>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }} sx={{ minWidth: 0 }}>
          <MainCard title='Pasivos' sx={{ height: '100%' }} contentSX={{ p: 2.5 }}>
            <Stack spacing={1.5}>
              <Box>
                <Typography variant='h5' sx={{ fontWeight: 700 }}>{format.euro(current.totalLiabilities)}</Typography>
                <Typography variant='body2' color='text.secondary'>Distribución de obligaciones pendientes</Typography>
              </Box>
              <Suspense fallback={<Box sx={{ height: 190 }} />}>
                <WealthCharts mode='liabilities' assets={[]} totalAssets={0} trend={[]} liabilities={liabilities} colors={chartColors} />
              </Suspense>
            </Stack>
          </MainCard>
        </Grid>
      </Grid>

      <MainCard title='Evolución del patrimonio' contentSX={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 2 }} spacing={1}>
          <Typography variant='body2' color='text.secondary'>Evolución de activos, pasivos y patrimonio neto según las capturas mensuales.</Typography>
          <Stack direction='row' spacing={0.5}>
            {([
              { value: '6m', label: '6 m' },
              { value: '1y', label: '1 año' },
              { value: '3y', label: '3 años' },
              { value: 'all', label: 'Todo' }
            ] as const).map(option => (
              <Button key={option.value} size='small' variant={historyRange === option.value ? 'contained' : 'text'} onClick={() => setHistoryRange(option.value)}>
                {option.label}
              </Button>
            ))}
          </Stack>
        </Stack>
        {historyLoading
          ? (
            <Stack sx={{ p: 3 }}>
              <Typography color='text.secondary'>Cargando histórico…</Typography>
            </Stack>
            )
          : trend.length < 2
            ? (
              <Stack spacing={0.5} sx={{ p: 2, alignItems: 'center', textAlign: 'center' }}>
                <Typography variant='subtitle1'>Tu evolución empezará a tomar forma aquí</Typography>
                <Typography variant='body2' color='text.secondary'>
                  Necesitamos al menos dos fotografías mensuales para mostrar una tendencia.
                </Typography>
              </Stack>
              )
            : (
              <>
                <Stack
                  direction='row'
                  spacing={2}
                  sx={{ flexWrap: 'wrap', mb: 1.5, px: 1 }}
                >
                  {[
                    { label: 'Patrimonio neto', color: theme.palette.primary.main },
                    { label: 'Activos', color: theme.palette.success.main },
                    { label: 'Pasivos', color: theme.palette.error.main }
                  ].map(item => (
                    <Stack
                      key={item.label}
                      direction='row'
                      spacing={0.75}
                      sx={{ alignItems: 'center' }}
                    >
                      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color }} />
                      <Typography variant='caption' color='text.secondary'>
                        {item.label}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
                <Suspense fallback={<Box sx={{ height: 300 }} />}>
                  <WealthCharts mode='trend' assets={[]} totalAssets={0} trend={trend} liabilities={[]} colors={chartColors} />
                </Suspense>
              </>
              )}
      </MainCard>

      <MainCard title='Histórico de capturas' contentSX={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-between' }} spacing={2}>
          <Typography variant='body2' color='text.secondary'>{snapshots.length} capturas disponibles</Typography>
          <Button size='small' onClick={() => setShowHistory(value => !value)}>{showHistory ? 'Ocultar histórico' : 'Consultar histórico'}</Button>
        </Stack>
        {showHistory && (historyLoading
          ? <Stack sx={{ p: 3 }}><Typography color='text.secondary'>Cargando histórico…</Typography></Stack>
          : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Periodo</TableCell>
                  <TableCell>Fecha de captura</TableCell>
                  <TableCell align='right'>Patrimonio neto</TableCell>
                  <TableCell align='right'>Activos conocidos</TableCell>
                  <TableCell align='right'>Pasivos</TableCell>
                  <TableCell>Estado</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {[...snapshots].sort((a, b) => b.capturedAt - a.capturedAt).map(snapshot => (
                  <TableRow key={snapshot.id}>
                    <TableCell>{snapshot.periodKey}</TableCell>
                    <TableCell>{dateTime(snapshot.capturedAt)}</TableCell>
                    <TableCell align='right'>{currency(snapshot.netWorth)}</TableCell>
                    <TableCell align='right'>{format.euro(snapshot.totalAssets)}</TableCell>
                    <TableCell align='right'>{format.euro(snapshot.totalLiabilities)}</TableCell>
                    <TableCell>
                      <Chip size='small' label={snapshot.valuationComplete ? 'Completa' : 'Parcial'} color={snapshot.valuationComplete ? 'success' : 'warning'} variant='outlined' />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            )
        )}
      </MainCard>
    </Stack>
  )
}

export default Wealth
