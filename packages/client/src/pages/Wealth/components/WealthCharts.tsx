import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react'
import { Box } from '@mui/material'
import type { ComponentProps } from 'react'

const WealthChartRenderer = lazy(() => import('./WealthChartRenderer'))

type WealthChartsProps = ComponentProps<typeof WealthChartRenderer>

interface ChartErrorBoundaryProps {
  children: ReactNode
}

interface ChartErrorBoundaryState {
  hasError: boolean
}

class ChartErrorBoundary extends Component<ChartErrorBoundaryProps, ChartErrorBoundaryState> {
  state: ChartErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError (): ChartErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch (error: Error, info: ErrorInfo) {
    console.error('Error rendering wealth chart', error, info)
  }

  render () {
    if (this.state.hasError) {
      return <Box sx={{ minHeight: 120, display: 'grid', placeItems: 'center', color: 'text.secondary' }}>No se ha podido mostrar esta gráfica.</Box>
    }

    return this.props.children
  }
}

const WealthCharts = (props: WealthChartsProps) => (
  <ChartErrorBoundary>
    <Suspense fallback={<Box sx={{ width: '100%', height: props.mode === 'liabilities' ? 190 : props.mode === 'trend' ? 300 : 250 }} />}>
      <WealthChartRenderer {...props} />
    </Suspense>
  </ChartErrorBoundary>
)

export default WealthCharts
