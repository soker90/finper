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

interface InvestmentDetail {
  id: string
  name: string
  type: string
  outstanding: number
  returnGenerated: number
  returnCollected: number
}

interface StockDetail {
  ticker: string
  name: string
  shares: number
  currentPrice: number | null
  currentValue: number | null
}

interface WealthBreakdown {
  investments?: InvestmentDetail[]
  stockPositions?: StockDetail[]
}

type HistoryRange = '6m' | '1y' | '3y' | 'all'

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const currency = (value: number | null) => value === null ? 'No disponible' : format.euro(value)
const dateTime = (value: number) => dateTimeFormatter.format(new Date(value))

const parseBreakdown = (value?: string): WealthBreakdown => {
  if (!value) return {}
  try {
    return JSON.parse(value) as WealthBreakdown
  } catch {
    return {}
  }
}

const Wealth = () => {
  const theme = useTheme()
  const [historyRange, setHistoryRange] = useState<HistoryRange>('1y')
  const [showDetails, setShowDetails] = useState(false)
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
  const breakdown = parseBreakdown(current.breakdown)
  const trendSnapshots = historyRange === 'all'
    ? snapshots
    : snapshots.slice(-({ '6m': 6, '1y': 12, '3y': 36 }[historyRange]))
  const trend = trendSnapshots.map(snapshot => ({
    period: snapshot.periodKey,
    netWorth: snapshot.netWorth,
    assets: snapshot.totalAssets,
    liabilities: snapshot.totalLiabilities
  }))
  const maxLiability = Math.max(current.totalLiabilities, 1)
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
        <Chip
          label={current.valuationComplete ? 'Valoración completa' : 'Valoración parcial'}
          color={current.valuationComplete ? 'success' : 'warning'}
          variant='outlined'
        />
      </Stack>

      {!current.valuationComplete && (
        <Alert severity='warning'>
          No se ha podido obtener la cotización de todas las acciones. El patrimonio neto no se muestra para evitar una valoración incompleta.
        </Alert>
      )}

      <Box sx={{
        p: { xs: 2.5, md: 3.5 },
        borderRadius: 3,
        color: '#fff',
        background: `linear-gradient(115deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
        position: 'relative',
        overflow: 'hidden'
      }}
      >
        <Box sx={{ position: 'absolute', width: 280, height: 280, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.12)', right: -75, top: -150 }} />
        <Box sx={{ position: 'absolute', width: 200, height: 200, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.1)', right: -35, top: -110 }} />
        <Stack spacing={2.5} sx={{ position: 'relative' }}>
          <Box>
            <Typography variant='subtitle1' sx={{ color: 'rgba(255,255,255,0.78)' }}>Patrimonio neto</Typography>
            <Typography variant='h3' sx={{ mt: 0.5, fontWeight: 700, letterSpacing: '-0.035em', overflowWrap: 'anywhere', fontSize: { xs: '2rem', sm: '2.6rem', md: '3rem' } }}>
              {currency(current.netWorth)}
            </Typography>
            {netWorthChange !== null && (
              <Stack direction='row' spacing={1} sx={{ alignItems: 'center', mt: 1 }}>
                <Chip
                  size='small'
                  label={`${netWorthChange > 0 ? '+' : ''}${format.euro(netWorthChange)}`}
                  sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: '#fff', fontWeight: 700 }}
                />
                {netWorthChangePercentage !== null && (
                  <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.82)' }}>
                    {netWorthChangePercentage > 0 ? '+' : ''}{netWorthChangePercentage.toFixed(1)} % frente a la captura anterior
                  </Typography>
                )}
              </Stack>
            )}
          </Box>
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)' }} />
          <Grid container spacing={3}>
            <Grid size={{ xs: 6, sm: 4 }}>
              <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.72)' }}>Activos</Typography>
              <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(current.totalAssets)}</Typography>
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.72)' }}>Pasivos</Typography>
              <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(current.totalLiabilities)}</Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.72)' }}>Liquidez disponible</Typography>
              <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(current.liquidity)}</Typography>
            </Grid>
          </Grid>
        </Stack>
      </Box>

      <Grid container spacing={2}>
        {[
          { label: 'Liquidez', value: current.liquidity, helper: 'Disponible en cuentas', color: theme.palette.info.main },
          { label: 'Inversiones', value: current.investmentValue, helper: 'Capital y rendimientos pendientes', color: theme.palette.primary.main },
          { label: 'Planes de pensiones', value: current.pensionValue, helper: 'Ahorro previsional', color: theme.palette.success.main },
          { label: 'Pasivos', value: current.totalLiabilities, helper: 'Obligaciones pendientes', color: theme.palette.error.main }
        ].map(metric => (
          <Grid key={metric.label} size={{ xs: 6, md: 3 }}>
            <MainCard contentSX={{ p: 2 }}>
              <Stack spacing={1}>
                <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: metric.color }} />
                  <Typography variant='body2' color='text.secondary'>{metric.label}</Typography>
                </Stack>
                <Typography variant='h5' sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>{format.euro(metric.value)}</Typography>
                <Typography variant='caption' color='text.secondary'>{metric.helper}</Typography>
              </Stack>
            </MainCard>
          </Grid>
        ))}
      </Grid>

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
            {current.investmentValue > 0 && (
              <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant='subtitle2' sx={{ mb: 1, fontWeight: 700 }}>Detalle de inversiones</Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant='body2' color='text.secondary'>Capital pendiente</Typography>
                    <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>Capital pendiente: {format.euro(current.investmentCapital)}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant='body2' color='text.secondary'>Rendimientos pendientes</Typography>
                    <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>Rendimientos generados pendientes de cobro: {format.euro(current.investmentPendingReturns)}</Typography>
                  </Grid>
                </Grid>
              </Box>
            )}
          </MainCard>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }} sx={{ minWidth: 0 }}>
          <MainCard title='Pasivos' sx={{ height: '100%' }} contentSX={{ p: 2.5 }}>
            <Stack spacing={1.5}>
              <Box>
                <Typography variant='h5' sx={{ fontWeight: 700 }}>{format.euro(current.totalLiabilities)}</Typography>
                <Typography variant='body2' color='text.secondary'>Distribución de obligaciones pendientes</Typography>
              </Box>
              <WealthCharts mode='liabilities' assets={[]} totalAssets={0} trend={[]} liabilities={liabilities} colors={chartColors} />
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
          ? <Stack sx={{ p: 3 }}><Typography color='text.secondary'>Cargando histórico…</Typography></Stack>
          : trend.length < 2
            ? <Stack spacing={0.5} sx={{ p: 2, alignItems: 'center', textAlign: 'center' }}>
              <Typography variant='subtitle1'>Tu evolución empezará a tomar forma aquí</Typography>
              <Typography variant='body2' color='text.secondary'>Necesitamos al menos dos fotografías mensuales para mostrar una tendencia.</Typography>
            </Stack>
            : (
              <>
                <Stack direction='row' spacing={2} sx={{ flexWrap: 'wrap', mb: 1.5, px: 1 }}>
                  {[
                    { label: 'Patrimonio neto', color: theme.palette.primary.main },
                    { label: 'Activos', color: theme.palette.success.main },
                    { label: 'Pasivos', color: theme.palette.error.main }
                  ].map(item => (
                    <Stack key={item.label} direction='row' spacing={0.75} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color }} />
                      <Typography variant='caption' color='text.secondary'>{item.label}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <Suspense fallback={<Box sx={{ height: 300 }} />}>
                  <WealthCharts mode='trend' assets={[]} totalAssets={0} trend={trend} liabilities={[]} colors={chartColors} />
                </Suspense>
              </>
              )}
      </MainCard>

      <MainCard title='Análisis por producto' contentSX={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-between' }} spacing={2}>
          <Typography variant='body2' color='text.secondary'>Consulta el capital, rendimientos y posiciones individuales cuando necesites más detalle.</Typography>
          <Button size='small' onClick={() => setShowDetails(value => !value)}>{showDetails ? 'Ocultar detalle' : 'Ver detalle'}</Button>
        </Stack>
        {showDetails && <>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant='body2' color='text.secondary'>Capital invertido</Typography>
            <Typography variant='h6' sx={{ fontWeight: 700 }}>{format.euro(current.investmentCapital)}</Typography>
            <Typography variant='caption' color='text.secondary'>Capital pendiente en inversiones</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant='body2' color='text.secondary'>Rendimientos pendientes</Typography>
            <Typography variant='h6' sx={{ fontWeight: 700 }}>{format.euro(current.investmentPendingReturns)}</Typography>
            <Typography variant='caption' color='text.secondary'>Generados y aún no cobrados</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant='body2' color='text.secondary'>Peso de los pasivos</Typography>
            <Typography variant='h6' sx={{ fontWeight: 700 }}>
              {current.totalAssets > 0
                ? `${(current.totalLiabilities / current.totalAssets * 100).toFixed(1)} %`
                : '—'}
            </Typography>
            <Typography variant='caption' color='text.secondary'>Pasivos sobre activos conocidos</Typography>
          </Grid>
        </Grid>
        {Boolean(breakdown.investments?.length || breakdown.stockPositions?.length)
          ? (
          <>
            <Divider sx={{ my: 2 }} />
            {Boolean(breakdown.investments?.length) && (
              <>
                <Typography variant='subtitle1' sx={{ mb: 1, fontWeight: 700 }}>Productos de inversión</Typography>
                <Table size='small'>
                  <TableHead>
                    <TableRow>
                      <TableCell>Producto</TableCell>
                      <TableCell align='right'>Capital</TableCell>
                      <TableCell align='right'>Generado</TableCell>
                      <TableCell align='right'>Cobrado</TableCell>
                      <TableCell align='right'>Pendiente</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {breakdown.investments?.map(item => (
                      <TableRow key={item.id}>
                        <TableCell>{item.name}</TableCell>
                        <TableCell align='right'>{format.euro(item.outstanding)}</TableCell>
                        <TableCell align='right'>{format.euro(item.returnGenerated)}</TableCell>
                        <TableCell align='right'>{format.euro(item.returnCollected)}</TableCell>
                        <TableCell align='right'>{format.euro(Math.max(item.returnGenerated - item.returnCollected, 0))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
            {Boolean(breakdown.stockPositions?.length) && (
              <>
                <Typography variant='subtitle1' sx={{ mt: 2, mb: 1, fontWeight: 700 }}>Acciones y posiciones cotizadas</Typography>
                <Table size='small'>
                  <TableHead>
                    <TableRow>
                      <TableCell>Activo</TableCell>
                      <TableCell align='right'>Títulos</TableCell>
                      <TableCell align='right'>Cotización</TableCell>
                      <TableCell align='right'>Valor actual</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {breakdown.stockPositions?.map(item => (
                      <TableRow key={item.ticker}>
                        <TableCell>
                          <Typography variant='body2' sx={{ fontWeight: 600 }}>{item.name}</Typography>
                          <Typography variant='caption' color='text.secondary'>{item.ticker}</Typography>
                        </TableCell>
                        <TableCell align='right'>{item.shares}</TableCell>
                        <TableCell align='right'>{currency(item.currentPrice)}</TableCell>
                        <TableCell align='right'>{currency(item.currentValue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </>
        ) : (
          <Typography variant='body2' color='text.secondary' sx={{ mt: 2 }}>
            El desglose por producto aparecerá aquí cuando la captura incluya posiciones detalladas.
          </Typography>
        )}
        </>}
      </MainCard>

      <MainCard title='Histórico de capturas' contentSX={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-between' }} spacing={2}>
          <Typography variant='body2' color='text.secondary'>{snapshots.length} capturas disponibles</Typography>
          <Button size='small' onClick={() => setShowHistory(value => !value)}>{showHistory ? 'Ocultar histórico' : 'Consultar histórico'}</Button>
        </Stack>
        {showHistory && (
        {historyLoading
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
            )}
        )}
      </MainCard>
    </Stack>
  )
}

export default Wealth
