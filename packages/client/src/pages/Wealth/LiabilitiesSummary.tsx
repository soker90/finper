import { lazy, Suspense } from 'react'
import { Box, Stack, Typography, Grid } from '@mui/material'
import { MainCard } from 'components'
import type { WealthChartColors, WealthLiability } from './wealth.types'

const WealthCharts = lazy(() => import('./WealthCharts'))

interface LiabilitiesSummaryProps {
  total: number
  liabilities: WealthLiability[]
  colors: WealthChartColors
}

const LiabilitiesSummary = ({ total, liabilities, colors }: LiabilitiesSummaryProps) => (
  <Grid size={{ xs: 12, md: 5 }} sx={{ minWidth: 0 }}>
    <MainCard title='Pasivos' sx={{ height: '100%' }} contentSX={{ p: 2.5 }}>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant='h5' sx={{ fontWeight: 700 }}>{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(total)}</Typography>
          <Typography variant='body2' color='text.secondary'>Distribución de obligaciones pendientes</Typography>
        </Box>
        <Suspense fallback={<Box sx={{ height: 190 }} />}>
          <WealthCharts mode='liabilities' assets={[]} totalAssets={0} trend={[]} liabilities={liabilities} colors={colors} />
        </Suspense>
      </Stack>
    </MainCard>
  </Grid>
)

export default LiabilitiesSummary
