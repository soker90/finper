import { Grid, Stack, Typography, Skeleton, Box } from '@mui/material'
import { FundOutlined, WalletOutlined, PieChartOutlined } from '@ant-design/icons'
import { type DashboardStats, useStocksSummary } from 'hooks'
import { format } from 'utils'
import MainCard from 'components/MainCard'
import SectionTitle from './SectionTitle'
import { hoverCardSx } from './shared'

interface InvestmentsSectionProps {
  stats: DashboardStats
}

const InvestmentsSection = ({ stats }: InvestmentsSectionProps) => {
  const { summary: stocks, isLoading: stocksLoading, error: stocksError } = useStocksSummary()
  const stockValue = stocks?.totalValue ?? null
  const stockCost = stocks?.totalCost ?? null
  const stockResult = stockValue !== null && stockCost !== null ? stockValue - stockCost : null
  const totalKnownValue = stats.investmentValue + stats.pensionValue + (stockValue ?? 0)
  const hasCompleteValuation = !stocksLoading && !stocksError && stockValue !== null

  const items = [
    {
      title: 'Acciones',
      value: stockValue,
      subtitle: stockCost === null ? 'Valor de mercado' : `Coste invertido: ${format.euro(stockCost)}`,
      result: stockResult,
      icon: <FundOutlined />,
      color: stockResult === null ? 'text.primary' : stockResult >= 0 ? 'success.main' : 'error.main'
    },
    {
      title: 'Otras inversiones',
      value: stats.investmentValue,
      subtitle: 'Capital pendiente y rendimientos generados',
      result: null,
      icon: <WalletOutlined />,
      color: 'text.primary'
    },
    {
      title: 'Planes de pensiones',
      value: stats.pensionValue,
      subtitle: 'Rentabilidad de los planes',
      result: null,
      icon: <PieChartOutlined />,
      color: stats.pensionReturnPct >= 0 ? 'success.main' : 'error.main',
      returnPct: stats.pensionReturnPct
    }
  ]

  return (
    <>
      <SectionTitle>Inversiones</SectionTitle>

      <Grid size={{ xs: 12 }}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'baseline' }}
            spacing={1}
          >
            <Typography variant='h4'>
              {stocksLoading ? <Skeleton width={150} /> : format.euro(totalKnownValue)}
            </Typography>
            <Typography variant='body2' color='textSecondary'>
              Valor conocido de la cartera
              {!hasCompleteValuation && ' · valoración parcial'}
            </Typography>
          </Stack>

          <Grid container spacing={2}>
            {items.map(item => (
              <Grid key={item.title} size={{ xs: 12, sm: 6, md: 4 }}>
                <MainCard
                  contentSX={{ p: 2.25 }}
                  sx={{ ...hoverCardSx, height: '100%' }}
                  secondary={
                    <Box sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center' }}>
                      {item.icon}
                    </Box>
                  }
                >
                  <Stack spacing={0.75}>
                    <Typography variant='body2' color='textSecondary'>{item.title}</Typography>
                    <Typography variant='h4'>
                      {item.title === 'Acciones' && stocksLoading
                        ? <Skeleton width={120} />
                        : item.value === null ? 'No disponible' : format.euro(item.value)}
                    </Typography>
                    <Typography variant='caption' color='textSecondary'>{item.subtitle}</Typography>
                    {item.result !== null && (
                      <Typography variant='body2' fontWeight={600} color={item.color}>
                        Resultado: {item.result > 0 ? '+' : ''}{format.euro(item.result)}
                      </Typography>
                    )}
                    {'returnPct' in item && (
                      <Typography variant='body2' fontWeight={600} color={item.color}>
                        {item.returnPct >= 0 ? '+' : ''}{item.returnPct.toFixed(2)} %
                      </Typography>
                    )}
                  </Stack>
                </MainCard>
              </Grid>
            ))}
          </Grid>
        </Stack>
      </Grid>
    </>
  )
}

export default InvestmentsSection
