import { Grid, Stack, Typography, Chip } from '@mui/material'
import { FundOutlined, WalletOutlined, PieChartOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons'
import { type DashboardStats, useStocksSummary } from 'hooks'
import { format } from 'utils'
import KpiCard from './KpiCard'
import SectionTitle from './SectionTitle'

interface InvestmentsSectionProps {
  stats: DashboardStats
}

const Performance = ({ value }: { value: number }) => {
  const isPositive = value >= 0
  return (
    <Chip
      size='small'
      variant='outlined'
      color={isPositive ? 'success' : 'error'}
      icon={isPositive ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
      label={`${value > 0 ? '+' : ''}${format.euro(value)}`}
      sx={{ height: 24, fontWeight: 600, '& .MuiChip-label': { px: 1 } }}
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
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Cartera total'
              value={stocksLoading ? 'Cargando…' : format.euro(totalKnownValue)}
              subtitle='Valor de las tres categorías'
              icon={<WalletOutlined />}
              color='primary'
              footer={(
                <Typography variant='caption' color='textSecondary'>
                  {hasCompleteValuation ? 'Valoración actualizada' : 'Falta alguna valoración'}
                </Typography>
              )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Acciones'
              value={stocksLoading ? 'Cargando…' : stockValue === null ? 'No disponible' : format.euro(stockValue)}
              subtitle={stockCost === null ? 'Valor de mercado' : `Coste: ${format.euro(stockCost)}`}
              icon={<FundOutlined />}
              color={stockResult === null ? 'primary' : stockResult >= 0 ? 'success' : 'error'}
              footer={stockResult === null
                ? undefined
                : (
                  <Stack direction='row' alignItems='center' justifyContent='space-between' spacing={1}>
                    <Typography variant='caption' color='textSecondary'>Resultado total</Typography>
                    <Stack direction='row' alignItems='center' spacing={0.75}>
                      <Performance value={stockResult} />
                      {stockReturnPct !== null && (
                        <Chip
                          size='small'
                          variant='outlined'
                          color={stockReturnPct >= 0 ? 'success' : 'error'}
                          label={`${stockReturnPct > 0 ? '+' : ''}${stockReturnPct.toFixed(2)} %`}
                          sx={{ height: 24, fontWeight: 600, '& .MuiChip-label': { px: 1 } }}
                        />
                      )}
                    </Stack>
                  </Stack>
                  )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Otras inversiones'
              value={format.euro(stats.investmentValue)}
              subtitle='Desglose de la inversión'
              icon={<WalletOutlined />}
              color='info'
              footer={
                <Stack spacing={0.75}>
                  <Stack direction='row' justifyContent='space-between' spacing={1}>
                    <Typography variant='caption' color='textSecondary'>Capital pendiente</Typography>
                    <Typography variant='caption' fontWeight={600}>{format.euro(stats.investmentCapital)}</Typography>
                  </Stack>
                  <Stack direction='row' justifyContent='space-between' spacing={1}>
                    <Typography variant='caption' color='textSecondary'>Rendimientos por cobrar</Typography>
                    <Typography variant='caption' fontWeight={600}>{format.euro(stats.investmentPendingReturns)}</Typography>
                  </Stack>
                </Stack>
              }
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
              title='Planes de pensiones'
              value={format.euro(stats.pensionValue)}
              subtitle='Valor acumulado'
              icon={<PieChartOutlined />}
              color={stats.pensionReturnPct >= 0 ? 'success' : 'error'}
              footer={
                <Stack direction='row' alignItems='center' justifyContent='space-between' spacing={1}>
                  <Typography variant='caption' color='textSecondary'>Rentabilidad</Typography>
                  <Chip
                    size='small'
                    variant='outlined'
                    color={stats.pensionReturnPct >= 0 ? 'success' : 'error'}
                    icon={stats.pensionReturnPct >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                    label={`${stats.pensionReturnPct >= 0 ? '+' : ''}${stats.pensionReturnPct.toFixed(2)} %`}
                    sx={{ height: 24, fontWeight: 600, '& .MuiChip-label': { px: 1 } }}
                  />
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
