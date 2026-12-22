import { lazy, Suspense } from 'react'
import { Box, Grid, Stack, Typography } from '@mui/material'
import { MainCard } from 'components'
import { format } from 'utils'
import type { WealthAssetBreakdown, WealthChartAsset, WealthChartColors } from './wealth.types'
import { formatCurrency } from './wealth.utils'

const WealthCharts = lazy(() => import('./WealthCharts'))

interface AssetCompositionProps {
  assets: WealthAssetBreakdown[]
  chartAssets: WealthChartAsset[]
  totalAssets: number
  colors: WealthChartColors
}

const AssetComposition = ({ assets, chartAssets, totalAssets, colors }: AssetCompositionProps) => (
  <Grid container spacing={2}>
    <Grid size={{ xs: 12, md: 7 }} sx={{ minWidth: 0 }}>
      <MainCard title='Composición de activos' contentSX={{ p: { xs: 2, sm: 2.5 } }}>
        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 6 }} sx={{ minWidth: 0 }}>
            <Suspense fallback={<Box sx={{ height: 250 }} />}>
              <WealthCharts mode='assets' assets={chartAssets} totalAssets={totalAssets} trend={[]} liabilities={[]} colors={colors} />
            </Suspense>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Stack spacing={2}>
              {assets.map(item => (
                <Box key={item.label}>
                  <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: 0.75, bgcolor: item.value === null ? 'action.disabled' : item.color, flexShrink: 0 }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant='body2' color='text.secondary'>{item.label}</Typography>
                      <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>{formatCurrency(item.value, format.euro)}</Typography>
                    </Box>
                    <Typography variant='caption' color='text.secondary'>
                      {item.percentage === null ? '—' : `${item.percentage.toFixed(1)} %`}
                    </Typography>
                  </Stack>
                  <Box sx={{ height: 5, mt: 0.75, borderRadius: 5, bgcolor: 'action.hover', overflow: 'hidden' }}>
                    <Box sx={{ height: '100%', width: `${item.percentage ?? 0}%`, bgcolor: item.color, borderRadius: 5 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          </Grid>
        </Grid>
      </MainCard>
    </Grid>
  </Grid>
)

export default AssetComposition
