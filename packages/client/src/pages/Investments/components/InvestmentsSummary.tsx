import { Box, Grid, Stack, Typography } from '@mui/material'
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
    { label: 'Capital aportado', value: totals.contributed },
    { label: 'Capital recuperado', value: totals.recovered },
    { label: 'Rendimiento generado', value: totals.generated },
    { label: 'Rendimiento cobrado', value: totals.collected }
  ]

  return (
    <MainCard title='Resumen de cartera' contentSX={{ p: 2.25 }} sx={{ mt: 2, mb: 2 }}>
      <Grid container spacing={2} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: 'action.hover', height: '100%' }}>
            <Typography variant='body2' color='text.secondary'>Capital pendiente</Typography>
            <Typography variant='h3' color='primary.main' sx={{ mt: 0.5 }}>{format.euro(totals.outstanding)}</Typography>
            <Typography variant='caption' color='text.secondary'>Importe que todavía no se ha recuperado</Typography>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Grid container spacing={2}>
            {metrics.map(({ label, value }) => (
              <Grid key={label} size={{ xs: 6, sm: 3 }}>
                <Stack spacing={0.5}>
                  <Typography variant='caption' color='text.secondary'>{label}</Typography>
                  <Typography variant='h6' sx={{ overflowWrap: 'anywhere' }}>{format.euro(value)}</Typography>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Grid>
      </Grid>
    </MainCard>
  )
}

export default InvestmentsSummary
