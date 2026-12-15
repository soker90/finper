import { Grid, Stack, Typography } from '@mui/material'
import { MainCard } from 'components'
import { format } from 'utils'

export type InvestmentTotals = {
  contributed: number
  recovered: number
  outstanding: number
  generated: number
  collected: number
}

type Props = { totals: InvestmentTotals }

const InvestmentsSummary = ({ totals }: Props) => {
  const metrics = [
    {
      label: 'Capital pendiente',
      value: totals.outstanding,
      color: 'primary.main',
      description: 'Importe que todavía no se ha recuperado'
    },
    { label: 'Capital aportado', value: totals.contributed },
    { label: 'Capital recuperado', value: totals.recovered },
    { label: 'Rendimiento generado', value: totals.generated },
    { label: 'Rendimiento cobrado', value: totals.collected }
  ]

  return (
    <>
      <Typography variant='h5' sx={{ mb: 2 }}>
        Resumen de cartera
      </Typography>
      <Grid container spacing={3} sx={{ mb: 2 }}>
        {metrics.map(({ label, value, color, description }) => (
          <Grid key={label} size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <MainCard contentSX={{ p: 2.25 }} sx={{ height: '100%' }}>
              <Stack spacing={0.5}>
                <Typography variant='h6' color='textSecondary'>
                  {label}
                </Typography>
                <Typography
                  variant='h4'
                  color={color ?? 'inherit'}
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  {format.euro(value)}
                </Typography>
              </Stack>
              {description && (
                <Typography variant='caption' color='textSecondary' sx={{ display: 'block', pt: 2.25 }}>
                  {description}
                </Typography>
              )}
            </MainCard>
          </Grid>
        ))}
      </Grid>
    </>
  )
}

export default InvestmentsSummary
