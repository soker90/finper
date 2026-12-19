import { Box, Chip, Grid, Typography } from '@mui/material'
import { FallOutlined, FundOutlined, PieChartOutlined, RiseOutlined, WalletOutlined } from '@ant-design/icons'
import { type DashboardStats, useStocksSummary } from 'hooks'
import { format } from 'utils'
import KpiCard from './KpiCard'
import SectionTitle from './SectionTitle'

interface InvestmentsSectionProps {
  stats: DashboardStats
}

interface StockInvestmentCardProps {
  value: number | null
  cost: number | null
  isLoading: boolean
}

interface PortfolioTotalCardProps extends InvestmentsSectionProps {
  stockValue: number | null
  isLoading: boolean
  hasError: boolean
}

interface PerformanceChipProps {
  value: number
  amount?: number
  percentage?: boolean
}

const PerformanceChip = ({ value, amount, percentage = false }: PerformanceChipProps) => {
  const isPositive = value >= 0
  const formattedValue = percentage
    ? `${amount === undefined ? '' : `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${format.euro(Math.abs(amount))} · `}${Math.abs(value).toFixed(2)} %`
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

const StockInvestmentCard = ({ value, cost, isLoading }: StockInvestmentCardProps) => {
  const result = value !== null && cost !== null ? value - cost : null
  const returnPct = result !== null && cost !== null && cost > 0
    ? (result / cost) * 100
    : null

  return (
    <KpiCard
      title='Acciones'
      value={isLoading ? 'Cargando…' : value === null ? 'No disponible' : format.euro(value)}
      subtitle={cost === null ? '' : `Coste invertido: ${format.euro(cost)}`}
      icon={<FundOutlined />}
      color={result === null ? 'primary' : result >= 0 ? 'success' : 'error'}
      footer={result === null
        ? <Typography variant='caption' color='textSecondary'>Rentabilidad no disponible</Typography>
        : (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.75 }}>
            <Typography variant='caption' color='textSecondary'>Resultado</Typography>
            {returnPct === null
              ? <PerformanceChip value={result} />
              : <PerformanceChip value={returnPct} amount={result} percentage />}
          </Box>
        )}
    />
  )
}

const OtherInvestmentsCard = ({ stats }: InvestmentsSectionProps) => (
  <KpiCard
    title='Otras inversiones'
    value={format.euro(stats.investmentValue)}
    subtitle=''
    icon={<WalletOutlined />}
    color='info'
    footer={(
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <Typography variant='caption' color='textSecondary'>
          Capital {format.euro(stats.investmentCapital)}
        </Typography>
        <Typography component='span' variant='caption' color='text.disabled'>·</Typography>
        <Typography variant='caption' color='textSecondary'>
          Por cobrar {format.euro(stats.investmentPendingReturns)}
        </Typography>
      </Box>
    )}
  />
)

const PensionPlanCard = ({ stats }: InvestmentsSectionProps) => (
  <KpiCard
    title='Planes de pensiones'
    value={format.euro(stats.pensionValue)}
    subtitle=''
    icon={<PieChartOutlined />}
    color={stats.pensionReturnPct >= 0 ? 'success' : 'error'}
    footer={(
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant='caption' color='textSecondary'>Rentabilidad</Typography>
        <PerformanceChip value={stats.pensionReturnPct} percentage />
      </Box>
    )}
  />
)

const PortfolioTotalCard = ({ stats, stockValue, isLoading, hasError }: PortfolioTotalCardProps) => {
  const totalKnownValue = stats.investmentValue + stats.pensionValue + (stockValue ?? 0)
  const hasCompleteValuation = !isLoading && !hasError && stockValue !== null

  return (
    <KpiCard
      title='Cartera total'
      value={isLoading ? 'Cargando…' : format.euro(totalKnownValue)}
      subtitle=''
      icon={<WalletOutlined />}
      color='primary'
      footer={(
        <Typography variant='caption' color='textSecondary'>
          3 categorías · {hasCompleteValuation ? 'Valoración actualizada' : 'Valoración parcial'}
        </Typography>
      )}
    />
  )
}

const InvestmentsSection = ({ stats }: InvestmentsSectionProps) => {
  const { summary, isLoading, error } = useStocksSummary()
  const stockValue = summary?.totalValue ?? null
  const stockCost = summary?.totalCost ?? null

  return (
    <>
      <SectionTitle>Inversiones</SectionTitle>
      <Grid size={{ xs: 12 }}>
        <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <PortfolioTotalCard stats={stats} stockValue={stockValue} isLoading={isLoading} hasError={Boolean(error)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <StockInvestmentCard value={stockValue} cost={stockCost} isLoading={isLoading} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <OtherInvestmentsCard stats={stats} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <PensionPlanCard stats={stats} />
            </Grid>
        </Grid>
      </Grid>
    </>
  )
}

export default InvestmentsSection
