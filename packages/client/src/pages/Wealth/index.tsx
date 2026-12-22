import { lazy, Suspense, useState } from 'react'
import { Alert, Box, Button, Chip, Divider, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { MainCard, LoadingList } from 'components'
import { format } from 'utils'
import { useWealthData } from './useWealthData'
import { formatCurrency, formatSnapshotDate } from './wealth.utils'

const WealthCharts = lazy(() => import('./WealthCharts'))

type HistoryRange = '6m' | '1y' | '3y' | 'all'

const Wealth = () => {
  const [historyRange, setHistoryRange] = useState<HistoryRange>('1y')
  const [showHistory, setShowHistory] = useState(false)
  const { current, error, isLoading, mutate, historyLoading, assetColors, chartColors, snapshots, chartAssets, liabilities, netWorthChange, trend } = useWealthData(historyRange)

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
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }} spacing={1}>
        <Stack spacing={0.5}>
          <Typography variant='h4'>Patrimonio</Typography>
          <Typography variant='body2' color='text.secondary'>
            Fotografía de {current.periodKey} · Capturada el {formatSnapshotDate(current.capturedAt)}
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
              {formatCurrency(current.netWorth, format.euro)}
            </Typography>
            {netWorthChange.amount !== null && (
              <Stack direction='row' spacing={1} sx={{ alignItems: 'center', mt: 1, flexWrap: 'wrap' }}>
                <Chip
                  size='small'
                  label={`${netWorthChange.amount! > 0 ? '+' : ''}${format.euro(netWorthChange.amount!)}`}
                  color={netWorthChange > 0 ? 'success' : netWorthChange.amount! < 0 ? 'error' : 'default'}
                  variant='outlined'
                />
                {netWorthChange.percentage !== null && (
                  <Typography variant='body2' color='text.secondary'>
                    {netWorthChange.percentage! > 0 ? '+' : ''}{netWorthChange.percentage!.toFixed(1)} % frente a la captura anterior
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
                          <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>{formatCurrency(item.value, format.euro)}</Typography>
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
                    <TableCell>{formatSnapshotDate(snapshot.capturedAt)}</TableCell>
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
