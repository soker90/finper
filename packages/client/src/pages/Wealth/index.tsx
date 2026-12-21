import useSWR from 'swr'
import { Alert, Button, Chip, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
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

const Metric = ({ label, value, helper }: { label: string, value: string, helper?: string }) => (
  <MainCard contentSX={{ p: 2.5 }} sx={{ height: '100%' }}>
    <Stack spacing={0.75}>
      <Typography variant='subtitle2' color='text.secondary'>{label}</Typography>
      <Typography variant='h4' sx={{ overflowWrap: 'anywhere' }}>{value}</Typography>
      {helper && <Typography variant='caption' color='text.secondary'>{helper}</Typography>}
    </Stack>
  </MainCard>
)

const Wealth = () => {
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

  const assets = [
    { label: 'Liquidez', value: current.liquidity },
    { label: 'Inversiones', value: current.investmentValue },
    { label: 'Planes de pensiones', value: current.pensionValue },
    { label: 'Acciones', value: current.stocksValue },
    { label: 'Deudas a cobrar', value: current.receivables }
  ]
  const liabilities = [
    { label: 'Deudas', value: current.debtsPayable },
    { label: 'Préstamos pendientes', value: current.loansPending },
    { label: 'Tarjetas pendientes', value: current.creditCardDebt }
  ]

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}>
        <Stack spacing={0.5}>
          <Typography variant='h4'>Patrimonio</Typography>
          <Typography variant='body2' color='text.secondary'>
            Fotografía de {current.periodKey} · Capturada el {dateTime(current.capturedAt)}
          </Typography>
        </Stack>
        <Chip label={current.valuationComplete ? 'Valoración completa' : 'Valoración parcial'} color={current.valuationComplete ? 'success' : 'warning'} variant='outlined' />
      </Stack>

      {!current.valuationComplete && (
        <Alert severity='warning'>
          No se ha podido obtener la cotización de todas las acciones. El patrimonio neto no se muestra para evitar una valoración incompleta.
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Metric label='Patrimonio neto' value={currency(current.netWorth)} helper='Activos y derechos de cobro menos pasivos' />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Metric label='Activos conocidos' value={currency(current.totalAssets)} helper='Incluye liquidez, inversiones y pensiones' />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Metric label='Pasivos' value={currency(current.totalLiabilities)} helper='Deudas, préstamos y tarjetas' />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Metric label='Liquidez' value={currency(current.liquidity)} helper='Saldo de cuentas activas' />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <MainCard title='Composición de activos' contentSX={{ p: 0 }}>
            <Table size='medium'>
              <TableBody>
                {assets.map(item => (
                  <TableRow key={item.label}>
                    <TableCell>{item.label}</TableCell>
                    <TableCell align='right'>{currency(item.value)}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Total conocido</TableCell>
                  <TableCell align='right' sx={{ fontWeight: 700 }}>{format.euro(current.totalAssets)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            {current.investmentValue > 0 && (
              <Stack spacing={0.5} sx={{ px: 2.5, py: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant='caption' color='text.secondary'>Detalle de inversiones</Typography>
                <Typography variant='body2'>Capital pendiente: {format.euro(current.investmentCapital)}</Typography>
                <Typography variant='body2'>Rendimientos generados pendientes de cobro: {format.euro(current.investmentPendingReturns)}</Typography>
              </Stack>
            )}
          </MainCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <MainCard title='Composición de pasivos' contentSX={{ p: 0 }}>
            <Table size='medium'>
              <TableBody>
                {liabilities.map(item => (
                  <TableRow key={item.label}>
                    <TableCell>{item.label}</TableCell>
                    <TableCell align='right'>{format.euro(item.value)}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Total pasivos</TableCell>
                  <TableCell align='right' sx={{ fontWeight: 700 }}>{format.euro(current.totalLiabilities)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </MainCard>
        </Grid>
      </Grid>

      <MainCard title='Evolución del patrimonio' contentSX={{ p: 0 }}>
        {historyLoading
          ? <Stack sx={{ p: 3 }}><Typography color='text.secondary'>Cargando histórico…</Typography></Stack>
          : history.length === 0
            ? <Stack sx={{ p: 3 }}><Typography color='text.secondary'>Todavía no hay fotografías históricas.</Typography></Stack>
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
                  {[...new Map([...history, current].map(snapshot => [snapshot.id, snapshot])).values()].sort((a, b) => b.capturedAt - a.capturedAt).map(snapshot => (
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
