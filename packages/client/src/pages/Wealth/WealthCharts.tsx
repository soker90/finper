import { lazy, Suspense } from 'react'
import { Box } from '@mui/material'
import type { ComponentProps } from 'react'

const WealthChartRenderer = lazy(() => import('./WealthChartRenderer'))

type WealthChartsProps = ComponentProps<typeof WealthChartRenderer>

const WealthCharts = (props: WealthChartsProps) => (
  <Suspense fallback={<Box sx={{ width: '100%', height: props.mode === 'liabilities' ? 190 : props.mode === 'trend' ? 300 : 250 }} />}>
    <WealthChartRenderer {...props} />
  </Suspense>
)

export default WealthCharts
