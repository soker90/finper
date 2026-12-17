import { Grid, Stack, Typography, Divider, Box, Skeleton, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material'
import { FundOutlined, LineChartOutlined, PieChartOutlined } from '@ant-design/icons'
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
  const totalKnownValue = stats.investmentValue + stats.pensionValue + (stockValue ?? 0)
  const hasCompleteValuation = !stocksLoading && !stocksError && stockValue !== null

  const categories = [
    {
      name: 'Acciones',
      value: stockValue,
      detail: stocks?.totalCost !== undefined ? `Coste invertido: ${format.euro(stocks.totalCost)}` : 'Valoración no disponible'
    },
    {
      name: 'Otras inversiones',
      value: stats.investmentValue,
      detail: 'Capital pendiente y rendimientos generados por cobrar'
    },
    {
      name: 'Planes de pensiones',
      value: stats.pensionValue,
      detail: 'Valor actual de los planes'
    }
  ]

  const distributionTotal = categories.reduce((total, category) => total + (category.value ?? 0), 0)

  return (
    <>
      <SectionTitle>Inversiones</SectionTitle>
      <Grid size={{ xs: 12 }}>
        <MainCard sx={hoverCardSx}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              justifyContent='space-between'
            >
              <Box>
                <Typography variant='body2' color='textSecondary'>Valor conocido de la cartera</Typography>
                <Typography variant='h3'>
                  {stocksLoading ? <Skeleton width={150} /> : format.euro(totalKnownValue)}
                </Typography>
                {!hasCompleteValuation && (
                  <Typography variant='caption' color='textSecondary'>
                    Total parcial: falta la valoración actual de las acciones.
                  </Typography>
                )}
              </Box>
              <Stack direction='row' spacing={2}>
                <Stack spacing={0.25}>
                  <Typography variant='caption' color='textSecondary'>Acciones</Typography>
                  <Typography variant='subtitle1'>
                    {stocksLoading ? <Skeleton width={90} /> : stockValue === null ? 'No disponible' : format.euro(stockValue)}
                  </Typography>
                </Stack>
                <Divider orientation='vertical' flexItem />
                <Stack spacing={0.25}>
                  <Typography variant='caption' color='textSecondary'>Otras inversiones</Typography>
                  <Typography variant='subtitle1'>{format.euro(stats.investmentValue)}</Typography>
                </Stack>
                <Divider orientation='vertical' flexItem />
                <Stack spacing={0.25}>
                  <Typography variant='caption' color='textSecondary'>Pensiones</Typography>
                  <Typography variant='subtitle1'>{format.euro(stats.pensionValue)}</Typography>
                </Stack>
              </Stack>
            </Stack>

            <Divider />

            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 5 }}>
                <Stack spacing={1.5}>
                  <Stack direction='row' spacing={1} alignItems='center'>
                    <PieChartOutlined />
                    <Typography variant='subtitle1'>Distribución de la cartera</Typography>
                  </Stack>
                  <Stack direction='row' height={12} borderRadius={6} overflow='hidden' bgcolor='action.hover'>
                    {categories.map(category => {
                      const value = category.value ?? 0
                      const percentage = distributionTotal > 0 ? value / distributionTotal * 100 : 0
                      return (
                        <Box
                          key={category.name}
                          sx={{
                            width: `${percentage}%`,
                            bgcolor: category.name === 'Acciones'
                              ? 'primary.main'
                              : category.name === 'Otras inversiones'
                                ? 'success.main'
                                : 'secondary.main'
                          }}
                        />
                      )
                    })}
                  </Stack>
                  {categories.map(category => {
                    const value = category.value ?? 0
                    const percentage = distributionTotal > 0 ? value / distributionTotal * 100 : 0
                    return (
                      <Stack key={category.name} direction='row' justifyContent='space-between' alignItems='center'>
                        <Stack direction='row' spacing={1} alignItems='center'>
                          <Box
                            sx={{
                              width: 9,
                              height: 9,
                              borderRadius: '50%',
                              bgcolor: category.name === 'Acciones'
                                ? 'primary.main'
                                : category.name === 'Otras inversiones'
                                  ? 'success.main'
                                  : 'secondary.main'
                            }}
                          />
                          <Typography variant='body2'>{category.name}</Typography>
                        </Stack>
                        <Typography variant='body2' color='textSecondary'>
                          {category.value === null ? '—' : `${percentage.toFixed(1)} %`}
                        </Typography>
                      </Stack>
                    )
                  })}
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, md: 7 }}>
                <Stack spacing={1}>
                  <Stack direction='row' spacing={1} alignItems='center'>
                    <LineChartOutlined />
                    <Typography variant='subtitle1'>Comparativa por categoría</Typography>
                  </Stack>
                  <Table size='small' aria-label='Comparativa de inversiones'>
                    <TableHead>
                      <TableRow>
                        <TableCell>Producto</TableCell>
                        <TableCell align='right'>Valor actual</TableCell>
                        <TableCell align='right'>Capital / coste</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell>Acciones</TableCell>
                        <TableCell align='right'>
                          {stocksLoading ? <Skeleton width={75} /> : stockValue === null ? 'No disponible' : format.euro(stockValue)}
                        </TableCell>
                        <TableCell align='right'>{stocks?.totalCost === undefined ? '—' : format.euro(stocks.totalCost)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Otras inversiones</TableCell>
                        <TableCell align='right'>{format.euro(stats.investmentValue)}</TableCell>
                        <TableCell align='right'>—</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Planes de pensiones</TableCell>
                        <TableCell align='right'>{format.euro(stats.pensionValue)}</TableCell>
                        <TableCell align='right'>
                          {stats.pension
                            ? format.euro(stats.pension.employeeAmount + stats.pension.companyAmount)
                            : '—'}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                  <Typography variant='caption' color='textSecondary'>
                    La rentabilidad global no se muestra todavía: las categorías no ofrecen una base homogénea de capital aportado y valoración.
                  </Typography>
                </Stack>
              </Grid>
            </Grid>

            <Divider />

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <PensionCard pension={stats.pension} pensionReturnPct={stats.pensionReturnPct} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <MainCard
                  title='Acciones'
                  secondary={<FundOutlined style={{ color: 'var(--mui-palette-primary-main)' }} />}
                  sx={{ height: '100%' }}
                >
                  <Stack spacing={1.5}>
                    <Stack direction='row' justifyContent='space-between'>
                      <Typography color='textSecondary'>Coste invertido</Typography>
                      <Typography fontWeight={600}>{stocks ? format.euro(stocks.totalCost) : 'No disponible'}</Typography>
                    </Stack>
                    <Stack direction='row' justifyContent='space-between'>
                      <Typography color='textSecondary'>Valor de mercado</Typography>
                      <Typography fontWeight={600}>{stockValue === null ? 'No disponible' : format.euro(stockValue)}</Typography>
                    </Stack>
                    {stockValue !== null && stocks && (
                      <Stack direction='row' justifyContent='space-between'>
                        <Typography color='textSecondary'>Resultado</Typography>
                        <Typography
                          fontWeight={600}
                          color={stockValue >= stocks.totalCost ? 'success.main' : 'error.main'}
                        >
                          {format.euro(stockValue - stocks.totalCost)}
                        </Typography>
                      </Stack>
                    )}
                  </Stack>
                </MainCard>
              </Grid>
            </Grid>
          </Stack>
        </MainCard>
      </Grid>
    </>
  )
}

export default InvestmentsSection
