import { lazy, Suspense } from 'react'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import { MainCard } from 'components'
import type { HistoryRange, WealthChartColors, WealthTrendPoint } from '../wealth.types'

const WealthCharts = lazy(() => import('./WealthCharts'))

interface WealthEvolutionProps {
  range: HistoryRange
  onRangeChange: (range: HistoryRange) => void
  loading: boolean
  error?: Error
  onRetry: () => void
  trend: WealthTrendPoint[]
  colors: WealthChartColors
}

const RANGE_OPTIONS: Array<{ value: HistoryRange; label: string }> = [
  { value: '6m', label: '6 m' },
  { value: '1y', label: '1 año' },
  { value: '3y', label: '3 años' },
  { value: 'all', label: 'Todo' }
]

const WealthEvolution = ({ range, onRangeChange, loading, error, onRetry, trend, colors }: WealthEvolutionProps) => (
  <MainCard title='Evolución del patrimonio' contentSX={{ p: { xs: 1.5, sm: 2.5 } }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 2 }} spacing={1}>
      <Typography variant='body2' color='text.secondary'>Evolución de activos, pasivos y patrimonio neto según las capturas mensuales.</Typography>
      <Stack direction='row' spacing={0.5}>
        {RANGE_OPTIONS.map(option => (
          <Button key={option.value} size='small' variant={range === option.value ? 'contained' : 'text'} onClick={() => onRangeChange(option.value)}>
            {option.label}
          </Button>
        ))}
      </Stack>
    </Stack>
    {error
        ? <Alert severity='error' action={<Button size='small' onClick={onRetry}>Reintentar</Button>}>No se ha podido cargar el histórico de patrimonio.</Alert>
        : loading
          ? <Stack sx={{ p: 3 }}><Typography color='text.secondary'>Cargando histórico…</Typography></Stack>
          : trend.length < 2
            ? (
              <Stack spacing={0.5} sx={{ p: 2, alignItems: 'center', textAlign: 'center' }}>
                <Typography variant='subtitle1'>Tu evolución empezará a tomar forma aquí</Typography>
                <Typography variant='body2' color='text.secondary'>Necesitamos al menos dos fotografías mensuales para mostrar una tendencia.</Typography>
              </Stack>
              )
            : (
              <>
                <Stack direction='row' spacing={2} sx={{ flexWrap: 'wrap', mb: 1.5, px: 1 }}>
                  {[
                    { label: 'Patrimonio neto', color: colors.primary },
                    { label: 'Activos', color: colors.success },
                    { label: 'Pasivos', color: colors.error }
                  ].map(item => (
                    <Stack key={item.label} direction='row' spacing={0.75} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color }} />
                      <Typography variant='caption' color='text.secondary'>{item.label}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <Suspense fallback={<Box sx={{ height: 300 }} />}>
                  <WealthCharts mode='trend' assets={[]} totalAssets={0} trend={trend} liabilities={[]} colors={colors} />
                </Suspense>
              </>
              )}
  </MainCard>
)

export default WealthEvolution
