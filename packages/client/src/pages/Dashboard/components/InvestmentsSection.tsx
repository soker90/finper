import { Grid, Stack, Typography, Chip } from '@mui/material'
import { FundOutlined, WalletOutlined, PieChartOutlined, RiseOutlined, FallOutlined } from '@ant-design/icons'
import { type DashboardStats, useStocksSummary } from 'hooks'
import { format } from 'utils'
import KpiCard from './KpiCard'
import SectionTitle from './SectionTitle'

interface InvestmentsSectionProps {
  stats: DashboardStats
}

const PerformanceChip = ({ value, percentage }: { value: number; percentage?: boolean }) => {
  const isPositive = value >= 0
  const formattedValue = percentage
    ? `${Math.abs(value).toFixed(2)} %`
    : format.euro(Math.abs(value))

  return (
    <Chip
      size='small'
      icon={isPositive
        ? <RiseOutlined style={{ fontSize: '0.75rem' }} />
        : <FallOutlined style={{ fontSize: '0.75rem' }} />}
      label={formattedValue}
      color={isPositive ? 'success' : 'error'}
      sx={{ height: 22, fontSize: '0.75rem' }}
    />
  )
}

const InvestmentsSection = ({ stats }: InvestmentsSectionProps) => {
  const { summary: stocks, isLoading: stocksLoading, error: stocksError } = useStocksSummary()
  const stockValue = stocks?.totalValue ?? null
  const stockCost = stocks?.totalCost ?? null
  const stockResult = stockValue !== null && stockCost !== null ? stockValue - stockCost : null
  const stockReturnPct = stockResult !== null && stockCost !== null && stockCost > 0
    ? (stockResult / stockCost) * 100
    : null
  const totalKnownValue = stats.investmentValue + stats.pensionValue + (stockValue ?? 0)
  const hasCompleteValuation = !stocksLoading && !stocksError && stockValue !== null

  return (
    <>
      <SectionTitle>Inversiones</SectionTitle>
      <Grid size={{ xs: 12 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Cartera total'
              value={stocksLoading ? 'Cargando…' : format.euro(totalKnownValue)}
              subtitle=''
              icon={<WalletOutlined />}
              color='primary'
              footer={
                <Typography variant='caption' color='textSecondary'>
                  3 categorías · {hasCompleteValuation ? 'Valoración actualizada' : 'Valoración parcial'}
                </Typography>
              }
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Acciones'
              value={stocksLoading ? 'Cargando…' : stockValue === null ? 'No disponible' : format.euro(stockValue)}
              subtitle={stockCost === null ? '' : `Coste invertido: ${format.euro(stockCost)}`}
              icon={<FundOutlined />}
              color={stockResult === null ? 'primary' : stockResult >= 0 ? 'success' : 'error'}
              footer={stockResult === null
                ? <Typography variant='caption' color='textSecondary'>Rentabilidad no disponible</Typography>
                : (
                  <Stack direction='row' alignItems='center' justifyContent='space-between' spacing={0.75}>
                    <Typography variant='caption' color='textSecondary'>Resultado</Typography>
                    <Stack direction='row' alignItems='center' spacing={0.5}>
                      <Typography variant='caption' color='textSecondary' fontWeight={600}>
                        {stockResult > 0 ? '+' : stockResult < 0 ? '−' : ''}{format.euro(Math.abs(stockResult))}
                      </Typography>
                      {stockReturnPct !== null && <PerformanceChip value={stockReturnPct} percentage />}
                    </Stack>
                  </Stack>
                  )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Otras inversiones'
              value={format.euro(stats.investmentValue)}
              subtitle=''
              icon={<WalletOutlined />}
              color='info'
              footer={
                <Stack direction='row' justifyContent='space-between' spacing={1}>
                  <Typography variant='caption' color='textSecondary'>
                    Capital {format.euro(stats.investmentCapital)}
                  </Typography>
                  <Typography component='span' variant='caption' color='text.disabled'>·</Typography>
                  <Typography variant='caption' color='textSecondary'>
                    Por cobrar {format.euro(stats.investmentPendingReturns)}
                  </Typography>
                </Stack>
              }
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Planes de pensiones'
              value={format.euro(stats.pensionValue)}
              subtitle=''
              icon={<PieChartOutlined />}
              color={stats.pensionReturnPct >= 0 ? 'success' : 'error'}
              footer={
                <Stack direction='row' alignItems='center' justifyContent='space-between' spacing={1}>
                  <Typography variant='caption' color='textSecondary'>Rentabilidad</Typography>
                  <PerformanceChip value={stats.pensionReturnPct} percentage />
                </Stack>
              }
            />
          </Grid>
        </Grid>
      </Grid>
    </>
  )
}

export default InvestmentsSection
