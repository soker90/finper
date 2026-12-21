import useSWR from 'swr'
import { Alert, Box, Button, Chip, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts'
import { MainCard, LoadingList } from 'components'
import { WEALTH_CURRENT, WEALTH_HISTORY } from 'constants/api-paths'
import { format } from 'utils'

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
}

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short'
})

const currency = (value: number | null) => value === null ? 'No disponible' : format.euro(value)
const dateTime = (value: number) => dateTimeFormatter.format(new Date(value))

const WealthTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null

  return (
    <Box sx={{
      p: 1.5,
      bgcolor: 'background.paper',
      border: 1,
      borderColor: 'divider',
      borderRadius: 2,
      boxShadow: 3
    }}>
      <Typography variant='caption' color='text.secondary'>{label}</Typography>
      {payload.map((item: any) => (
        <Stack key={item.dataKey} direction='row' spacing={1} alignItems='center'>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: item.color }} />
          <Typography variant='body2'>{item.name}: <strong>{format.euro(item.value)}</strong></Typography>
        </Stack>
      ))}
    </Box>
  )
}

const Wealth = () => {
  const theme = useTheme()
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
    .map((item, index) => ({ ...item, color: assetColors[index] }))
    .filter((item): item is { label: string; value: number; color: string } => item.value !== null && item.value > 0)
  const liabilities = [
    { label: 'Deudas', value: current.debtsPayable, color: theme.palette.error.light },
    { label: 'Préstamos pendientes', value: current.loansPending, color: theme.palette.error.main },
    { label: 'Tarjetas pendientes', value: current.creditCardDebt, color: theme.palette.error.dark }
  ]
  const snapshots = [...new Map([...history, current].map(snapshot => [snapshot.id, snapshot])).values()]
    .sort((a, b) => a.capturedAt - b.capturedAt)
  const trend = snapshots.map(snapshot => ({
    period: snapshot.periodKey,
    netWorth: snapshot.netWorth,
    assets: snapshot.totalAssets,
    liabilities: snapshot.totalLiabilities
  }))
  const hasTrend = trend.length > 1
  const maxLiability = Math.max(current.totalLiabilities, 1)

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}>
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
      }}>
        <Box sx={{
          position: 'absolute',
          width: 260,
          height: 260,
          borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.12)',
          right: -70,
          top: -135
        }} />
        <Box sx={{
          position: 'absolute',
          width: 190,
          height: 190,
          borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.1)',
          right: -30,
          top: -100
        }} />
        <Stack spacing={2} sx={{ position: 'relative' }}>
          <Typography variant='subtitle1' sx={{ color: 'rgba(255,255,255,0.78)' }}>Patrimonio neto</Typography>
          <Typography
            variant='h3'
            sx={{ fontWeight: 700, letterSpacing: '-0.035em', overflowWrap: 'anywhere', fontSize: { xs: '2rem', sm: '2.6rem', md: '3rem' } }}
          >
            {currency(current.netWorth)}
          </Typography>
          <Grid container spacing={3} sx={{ pt: 1 }}>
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
        <Grid size={{ xs: 12, md: 7 }}>
          <MainCard title='Composición de activos' contentSX={{ p: { xs: 2, sm: 2.5 } }}>
            <Grid container spacing={2} alignItems='center'>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Box sx={{ width: '100%', height: 230, position: 'relative' }}>
                  {chartAssets.length > 0
                    ? (
                      <>
                        <ResponsiveContainer width='100%' height='100%'>
                          <PieChart>
                            <Pie
                              data={chartAssets}
                              dataKey='value'
                              nameKey='label'
                              innerRadius='64%'
                              outerRadius='88%'
                              paddingAngle={2}
                              stroke='none'
                            >
                              {chartAssets.map(item => <Cell key={item.label} fill={item.color} />)}
                            </Pie>
                            <Tooltip formatter={(value) => format.euro(Number(value))} />
                          </PieChart>
                        </ResponsiveContainer>
                        <Stack sx={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }} spacing={0.25}>
                          <Typography variant='caption' color='text.secondary'>Total activos</Typography>
                          <Typography variant='h6' fontWeight={700}>{format.euro(current.totalAssets)}</Typography>
                        </Stack>
                      </>
                    )
                    : <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}><Typography color='text.secondary'>Sin activos para representar</Typography></Stack>}
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={1.75}>
                  {assets.map((item, index) => (
                    <Stack key={item.label} direction='row' spacing={1} alignItems='center'>
                      <Box sx={{ width: 10, height: 10, borderRadius: 0.75, bgcolor: item.value === null ? 'action.disabled' : assetColors[index], flexShrink: 0 }} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant='body2' color='text.secondary'>{item.label}</Typography>
                        <Typography variant='subtitle2' fontWeight={600}>{currency(item.value)}</Typography>
                      </Box>
                    </Stack>
                  ))}
                </Stack>
              </Grid>
            </Grid>
            {current.investmentValue > 0 && (
              <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant='caption' color='text.secondary'>Detalle de inversiones</Typography>
                <Grid container spacing={2} sx={{ mt: 0.25 }}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant='body2' color='text.secondary'>Capital pendiente</Typography>
                    <Typography variant='subtitle2'>{format.euro(current.investmentCapital)}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant='body2' color='text.secondary'>Rendimientos pendientes</Typography>
                    <Typography variant='subtitle2'>{format.euro(current.investmentPendingReturns)}</Typography>
                  </Grid>
                </Grid>
              </Box>
            )}
          </MainCard>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <MainCard title='Composición de pasivos' sx={{ height: '100%' }} contentSX={{ p: 2.5 }}>
            <Stack spacing={2.5}>
              <Box>
                <Typography variant='h5' fontWeight={700}>{format.euro(current.totalLiabilities)}</Typography>
                <Typography variant='body2' color='text.secondary'>Total de obligaciones pendientes</Typography>
              </Box>
              <Stack direction='row' spacing={0.5} sx={{ height: 12, borderRadius: 10, overflow: 'hidden', bgcolor: 'action.hover' }}>
                {liabilities.map(item => item.value > 0 && (
                  <Box key={item.label} sx={{ width: `${item.value / maxLiability * 100}%`, bgcolor: item.color, minWidth: 2 }} />
                ))}
              </Stack>
              <Stack spacing={2}>
                {liabilities.map(item => (
                  <Stack key={item.label} direction='row' justifyContent='space-between' alignItems='center' spacing={2}>
                    <Stack direction='row' alignItems='center' spacing={1} minWidth={0}>
                      <Box sx={{ width: 10, height: 10, borderRadius: 0.75, bgcolor: item.color, flexShrink: 0 }} />
                      <Typography variant='body2' color='text.secondary'>{item.label}</Typography>
                    </Stack>
                    <Typography variant='subtitle2' fontWeight={600} sx={{ whiteSpace: 'nowrap' }}>{format.euro(item.value)}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          </MainCard>
        </Grid>
      </Grid>

      <MainCard title='Evolución del patrimonio' contentSX={{ p: { xs: 1.5, sm: 2.5 } }}>
        {historyLoading
          ? <Stack sx={{ p: 3 }}><Typography color='text.secondary'>Cargando histórico…</Typography></Stack>
          : !hasTrend
            ? <Stack spacing={0.5} sx={{ p: 2, alignItems: 'center', textAlign: 'center' }}>
                <Typography variant='subtitle1'>Tu evolución empezará a tomar forma aquí</Typography>
                <Typography variant='body2' color='text.secondary'>Necesitamos al menos dos fotografías mensuales para mostrar una tendencia.</Typography>
              </Stack>
            : (
              <>
                <Stack direction='row' spacing={2} flexWrap='wrap' sx={{ mb: 1.5, px: 1 }}>
                  {[
                    { label: 'Patrimonio neto', color: theme.palette.primary.main },
                    { label: 'Activos', color: theme.palette.success.main },
                    { label: 'Pasivos', color: theme.palette.error.main }
                  ].map(item => (
                    <Stack key={item.label} direction='row' spacing={0.75} alignItems='center'>
                      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color }} />
                      <Typography variant='caption' color='text.secondary'>{item.label}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <ResponsiveContainer width='100%' height={290}>
                  <AreaChart data={trend} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
                    <defs>
                      <linearGradient id='wealthNetWorth' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='0%' stopColor={theme.palette.primary.main} stopOpacity={0.22} />
                        <stop offset='95%' stopColor={theme.palette.primary.main} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={theme.palette.divider} strokeDasharray='3 3' vertical={false} />
                    <XAxis dataKey='period' tick={{ fontSize: 12, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={value => format.euro(value)} tick={{ fontSize: 11, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} width={78} />
                    <Tooltip content={<WealthTooltip />} />
                    <Area type='monotone' dataKey='netWorth' name='Patrimonio neto' stroke={theme.palette.primary.main} strokeWidth={3} fill='url(#wealthNetWorth)' connectNulls={false} />
                    <Area type='monotone' dataKey='assets' name='Activos' stroke={theme.palette.success.main} strokeWidth={2} fill='none' />
                    <Area type='monotone' dataKey='liabilities' name='Pasivos' stroke={theme.palette.error.main} strokeWidth={2} fill='none' />
                  </AreaChart>
                </ResponsiveContainer>
              </>
              )}
      </MainCard>

      <MainCard title='Histórico de capturas' contentSX={{ p: 0 }}>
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
      </MainCard>
    </Stack>
  )
}

export default Wealth
