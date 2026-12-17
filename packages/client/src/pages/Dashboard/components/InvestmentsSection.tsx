import { Grid, Stack, Typography, Divider, Box, Skeleton } from '@mui/material'
import { FundOutlined, RiseOutlined, WalletOutlined, PieChartOutlined } from '@ant-design/icons'
import { type DashboardStats, useStocksSummary } from 'hooks'
import { format } from 'utils'
import MainCard from 'components/MainCard'
import SectionTitle from './SectionTitle'
import PensionCard from './budget/PensionCard'
import { hoverCardSx } from './shared'

interface InvestmentsSectionProps {
  stats: DashboardStats
}

const InvestmentsSection = ({ stats }: InvestmentsSectionProps) => {
  const { summary: stocks, isLoading: stocksLoading, error: stocksError } = useStocksSummary()
  const stockValue = stocks?.totalValue ?? null
  const knownValues = [
    { name: 'Acciones', value: stockValue, color: 'primary.main', icon: <FundOutlined /> },
    { name: 'Otras inversiones', value: stats.investmentValue, color: 'success.main', icon: <WalletOutlined /> },
    { name: 'Planes de pensiones', value: stats.pensionValue, color: 'secondary.main', icon: <PieChartOutlined /> }
  ]
  const totalKnownValue = knownValues.reduce((total, item) => total + (item.value ?? 0), 0)
  const distributionTotal = totalKnownValue
  const hasCompleteValuation = !stocksLoading && !stocksError && stockValue !== null

  return (
    <>
      <SectionTitle>Inversiones</SectionTitle>

      <Grid size={{ xs: 12 }}>
        <MainCard sx={hoverCardSx}>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              alignItems={{ xs: 'flex-start', md: 'center' }}
              justifyContent='space-between'
              spacing={1}
            >
              <Box>
                <Typography variant='body2' color='textSecondary'>Valor conocido de la cartera</Typography>
                <Typography variant='h3'>
                  {stocksLoading ? <Skeleton width={160} /> : format.euro(totalKnownValue)}
                </Typography>
                {!hasCompleteValuation && (
                  <Typography variant='caption' color='textSecondary'>
                    Importe parcial: no se ha podido obtener la valoración de las acciones.
                  </Typography>
                )}
              </Box>

              <Stack direction='row' spacing={3} divider={<Divider orientation='vertical' flexItem />}>
                {knownValues.map(item => (
                  <Stack key={item.name} spacing={0.25}>
                    <Typography variant='caption' color='textSecondary'>{item.name}</Typography>
                    <Typography variant='h6'>
                      {item.name === 'Acciones' && stocksLoading
                        ? <Skeleton width={90} />
                        : item.value === null ? 'No disponible' : format.euro(item.value)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Stack>

            <Divider />

            <Stack spacing={1}>
              <Stack direction='row' justifyContent='space-between' alignItems='center'>
                <Stack direction='row' spacing={1} alignItems='center'>
                  <RiseOutlined />
                  <Typography variant='subtitle2'>Distribución de la cartera</Typography>
                </Stack>
                <Typography variant='caption' color='textSecondary'>
                  {hasCompleteValuation ? 'Por valor actual' : 'Valoración parcial'}
                </Typography>
              </Stack>

              <Stack
                direction='row'
                height={14}
                borderRadius={7}
                overflow='hidden'
                bgcolor='action.hover'
                aria-label='Distribución de la cartera'
              >
                {knownValues.map(item => {
                  const percentage = distributionTotal > 0 && item.value !== null
                    ? item.value / distributionTotal * 100
                    : 0
                  return (
                    <Box
                      key={item.name}
                      sx={{ width: `${percentage}%`, bgcolor: item.color, transition: 'width 250ms ease' }}
                    />
                  )
                })}
              </Stack>

              <Grid container spacing={2}>
                {knownValues.map(item => {
                  const percentage = distributionTotal > 0 && item.value !== null
                    ? item.value / distributionTotal * 100
                    : null
                  return (
                    <Grid key={item.name} size={{ xs: 12, sm: 4 }}>
                      <Stack direction='row' spacing={1} alignItems='center'>
                        <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color, flexShrink: 0 }} />
                        <Typography variant='body2' color='textSecondary'>{item.name}</Typography>
                        <Box flex={1} />
                        <Typography variant='body2' fontWeight={600}>
                          {percentage === null ? '—' : `${percentage.toFixed(1)} %`}
                        </Typography>
                      </Stack>
                    </Grid>
                  )
                })}
              </Grid>
            </Stack>
          </Stack>
        </MainCard>
      </Grid>

      <Grid size={{ xs: 12, md: 8 }}>
        <PensionCard pension={stats.pension} pensionReturnPct={stats.pensionReturnPct} />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <MainCard
          title='Acciones'
          secondary={<FundOutlined style={{ color: 'var(--mui-palette-primary-main)' }} />}
          sx={{ ...hoverCardSx, height: '100%' }}
        >
          <Stack spacing={2}>
            <Box>
              <Typography variant='body2' color='textSecondary'>Coste invertido</Typography>
              <Typography variant='h5'>
                {stocksLoading ? <Skeleton width={100} /> : stocks ? format.euro(stocks.totalCost) : 'No disponible'}
              </Typography>
            </Box>
            <Divider />
            <Box>
              <Typography variant='body2' color='textSecondary'>Valor de mercado</Typography>
              <Typography variant='h5'>
                {stocksLoading ? <Skeleton width={100} /> : stockValue === null ? 'No disponible' : format.euro(stockValue)}
              </Typography>
            </Box>
            {stockValue !== null && stocks && (
              <>
                <Divider />
                <Box>
                  <Typography variant='body2' color='textSecondary'>Resultado</Typography>
                  <Typography
                    variant='h5'
                    color={stockValue >= stocks.totalCost ? 'success.main' : 'error.main'}
                  >
                    {format.euro(stockValue - stocks.totalCost)}
                  </Typography>
                </Box>
              </>
            )}
          </Stack>
        </MainCard>
      </Grid>
    </>
  )
}

export default InvestmentsSection
