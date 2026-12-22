import { lazy, Suspense } from 'react'
import { Box, Stack, Typography } from '@mui/material'
import { format } from 'utils'

const Area = lazy(() => import('recharts').then(module => ({ default: module.Area })))
const AreaChart = lazy(() => import('recharts').then(module => ({ default: module.AreaChart })))
const Bar = lazy(() => import('recharts').then(module => ({ default: module.Bar })))
const BarChart = lazy(() => import('recharts').then(module => ({ default: module.BarChart })))
const CartesianGrid = lazy(() => import('recharts').then(module => ({ default: module.CartesianGrid })))
const Cell = lazy(() => import('recharts').then(module => ({ default: module.Cell })))
const Pie = lazy(() => import('recharts').then(module => ({ default: module.Pie })))
const PieChart = lazy(() => import('recharts').then(module => ({ default: module.PieChart })))
const ResponsiveContainer = lazy(() => import('recharts').then(module => ({ default: module.ResponsiveContainer })))
const Tooltip = lazy(() => import('recharts').then(module => ({ default: module.Tooltip })))
const XAxis = lazy(() => import('recharts').then(module => ({ default: module.XAxis })))
const YAxis = lazy(() => import('recharts').then(module => ({ default: module.YAxis })))

interface ChartAsset {
  label: string
  value: number
  color: string
  percentage: number
}

interface TrendPoint {
  period: string
  netWorth: number | null
  assets: number
  liabilities: number
}

interface WealthChartsProps {
  mode: 'assets' | 'trend' | 'liabilities'
  assets: ChartAsset[]
  totalAssets: number
  trend: TrendPoint[]
  liabilities: Array<{ label: string; value: number; color: string }>
  colors: {
    primary: string
    success: string
    error: string
    divider: string
    text: string
    background: string
  }
}

const WealthTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null

  return (
    <Box sx={{ p: 1.5, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 2, boxShadow: 3 }}>
      <Typography variant='caption' color='text.secondary'>{label}</Typography>
      {payload.map((item: any) => (
        <Stack key={item.dataKey} direction='row' spacing={1} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: item.color }} />
          <Typography variant='body2'>{item.name}: <strong>{format.euro(item.value)}</strong></Typography>
        </Stack>
      ))}
    </Box>
  )
}

const AssetTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null

  const item = payload[0]
  return (
    <Box
      sx={{
        px: 1.5,
        py: 1,
        bgcolor: 'background.paper',
        color: 'text.primary',
        border: 1,
        borderColor: 'divider',
        borderRadius: 1.5,
        boxShadow: 4,
        opacity: 1,
        whiteSpace: 'nowrap'
      }}
    >
      <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
        <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.payload.color, flexShrink: 0 }} />
        <Typography variant='body2' sx={{ fontWeight: 600 }}>{item.name}</Typography>
      </Stack>
      <Typography variant='body2' sx={{ mt: 0.25, fontWeight: 700 }}>
        {format.euro(Number(item.value))}
      </Typography>
    </Box>
  )
}

const WealthCharts = ({ mode, assets, totalAssets, trend, liabilities, colors }: WealthChartsProps) => (
  <Suspense fallback={<Box sx={{ width: '100%', height: mode === 'liabilities' ? 190 : mode === 'trend' ? 300 : 250 }} />}>
    <>
      {mode === 'assets' && (
        <Box sx={{ width: '100%', minWidth: 0, height: 250, position: 'relative' }}>
          {assets.length > 0
            ? (
              <>
                <ResponsiveContainer width='100%' height='100%' minWidth={0} minHeight={1}>
                  <PieChart>
                    <Pie data={assets} dataKey='value' nameKey='label' innerRadius='66%' outerRadius='90%' paddingAngle={2} stroke='none'>
                      {assets.map(item => <Cell key={item.label} fill={item.color} />)}
                    </Pie>
                    <Tooltip content={<AssetTooltip />} wrapperStyle={{ zIndex: 10, pointerEvents: 'none' }} />
                  </PieChart>
                </ResponsiveContainer>
                <Stack sx={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }} spacing={0.25}>
                  <Typography variant='caption' color='text.secondary'>Total activos</Typography>
                  <Typography variant='h6' sx={{ fontWeight: 700 }}>{format.euro(totalAssets)}</Typography>
                </Stack>
              </>
              )
            : <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}><Typography color='text.secondary'>Sin activos para representar</Typography></Stack>}
        </Box>
      )}
  
      {mode === 'liabilities' && (
        <Box sx={{ width: '100%', minWidth: 0, height: 190 }}>
          <ResponsiveContainer width='100%' height='100%' minWidth={0} minHeight={1}>
            <BarChart data={liabilities} layout='vertical' margin={{ top: 4, right: 12, left: 8, bottom: 4 }}>
              <CartesianGrid stroke={colors.divider} strokeDasharray='3 3' horizontal={false} />
              <XAxis type='number' tickFormatter={value => format.euro(value)} tick={{ fontSize: 10, fill: colors.text }} axisLine={false} tickLine={false} />
              <YAxis type='category' dataKey='label' width={118} tick={{ fontSize: 11, fill: colors.text }} axisLine={false} tickLine={false} />
              <Tooltip formatter={value => format.euro(Number(value))} />
              <Bar dataKey='value' name='Pendiente' radius={[0, 5, 5, 0]}>
                {liabilities.map(item => <Cell key={item.label} fill={item.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
      {mode === 'trend' && trend.length > 1 && (
        <Box sx={{ width: '100%', minWidth: 0, height: 300 }}>
          <ResponsiveContainer width='100%' height='100%' minWidth={0} minHeight={1}>
            <AreaChart data={trend} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
              <defs>
                <linearGradient id='wealthNetWorth' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='0%' stopColor={colors.primary} stopOpacity={0.22} />
                  <stop offset='95%' stopColor={colors.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={colors.divider} strokeDasharray='3 3' vertical={false} />
              <XAxis dataKey='period' tick={{ fontSize: 12, fill: colors.text }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={value => format.euro(value)} tick={{ fontSize: 11, fill: colors.text }} axisLine={false} tickLine={false} width={78} />
              <Tooltip content={<WealthTooltip />} />
              <Area type='monotone' dataKey='netWorth' name='Patrimonio neto' stroke={colors.primary} strokeWidth={3} fill='url(#wealthNetWorth)' connectNulls={false} />
              <Area type='monotone' dataKey='assets' name='Activos' stroke={colors.success} strokeWidth={2} fill='none' />
              <Area type='monotone' dataKey='liabilities' name='Pasivos' stroke={colors.error} strokeWidth={2} fill='none' />
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      )}
    </>
  </Suspense>
)

export default WealthCharts
