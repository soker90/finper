import { Grid, Typography } from '@mui/material'
import { FundOutlined, WalletOutlined, PieChartOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons'
import { type DashboardStats, useStocksSummary } from 'hooks'
import { format } from 'utils'
import KpiCard from './KpiCard'
import SectionTitle from './SectionTitle'

interface InvestmentsSectionProps {
  stats: DashboardStats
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

  const items = [
    {
      title: 'Acciones',
      value: stockValue,
      subtitle: stockCost === null ? 'Valor de mercado' : `Coste: ${format.euro(stockCost)}`,
      trend: stockResult === null
        ? undefined
        : (
          <Typography
            component='span'
            variant='caption'
            fontWeight={600}
            sx={{ ml: 1, color: stockResult >= 0 ? 'success.main' : 'error.main', display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
          >
            {stockResult >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}{' '}
            {stockResult > 0 ? '+' : ''}{format.euro(stockResult)}
            {stockReturnPct !== null && ` · ${stockReturnPct > 0 ? '+' : ''}${stockReturnPct.toFixed(2)} %`}
          </Typography>
          ),
      icon: <FundOutlined />,
      color: stockResult === null ? 'primary' : stockResult >= 0 ? 'success' : 'error'
    },
    {
      title: 'Otras inversiones',
      value: stats.investmentValue,
      subtitle: `Capital pendiente: ${format.euro(stats.investmentCapital)} · Rendimientos por cobrar: ${format.euro(stats.investmentPendingReturns)}`,
      icon: <WalletOutlined />,
      color: 'info'
    },
    {
      title: 'Planes de pensiones',
      value: stats.pensionValue,
      subtitle: 'Rentabilidad acumulada',
      trend: (
        <Typography
          component='span'
          variant='caption'
          fontWeight={600}
          sx={{ ml: 1, color: stats.pensionReturnPct >= 0 ? 'success.main' : 'error.main', display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
        >
          {stats.pensionReturnPct >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}{' '}
          {stats.pensionReturnPct >= 0 ? '+' : ''}{stats.pensionReturnPct.toFixed(2)} %
        </Typography>
        ),
      icon: <PieChartOutlined />,
      color: stats.pensionReturnPct >= 0 ? 'success' : 'error'
    }
  ]

  return (
    <>
      <SectionTitle>Inversiones</SectionTitle>

      <Grid size={{ xs: 12 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Cartera total'
              value={stocksLoading ? 'Cargando…' : format.euro(totalKnownValue)}
              subtitle={hasCompleteValuation ? 'Valor de todas las inversiones' : 'Valoración parcial disponible'}
              icon={<WalletOutlined />}
              color='primary'
            />
          </Grid>

          {items.map(item => (
              <Grid key={item.title} size={{ xs: 12, sm: 6, md: 3 }}>
                <KpiCard
                  title={item.title}
                  value={
                    item.title === 'Acciones' && stocksLoading
                      ? 'Cargando…'
                      : item.value === null ? 'No disponible' : format.euro(item.value)
                  }
                  subtitle={item.subtitle}
                  icon={item.icon}
                  trend={item.trend}
                  color={item.color}
                />
              </Grid>
          ))}
        </Grid>
      </Grid>
    </>
  )
}

export default InvestmentsSection
