import { Box, Chip, Divider, Grid, Stack, Typography } from '@mui/material'
import { MainCard } from 'components'
import { format } from 'utils'
import type { WealthSnapshot } from '../wealth.types'
import { formatCurrency } from '../wealth.utils'

interface WealthNetWorthCardProps {
  snapshot: WealthSnapshot
  change: { amount: number | null; percentage: number | null }
}

const WealthNetWorthCard = ({ snapshot, change }: WealthNetWorthCardProps) => (
  <MainCard
    title='Patrimonio neto'
    secondary={(
      <Chip
        label={snapshot.valuationComplete ? 'Valoración completa' : 'Valoración parcial'}
        color={snapshot.valuationComplete ? 'success' : 'warning'}
        variant='outlined'
        size='small'
      />
    )}
    contentSX={{ p: { xs: 2.5, sm: 3 } }}
  >
    <Stack spacing={2.5}>
      <Box>
        <Typography
          variant='h3'
          sx={{
            fontWeight: 700,
            letterSpacing: '-0.035em',
            overflowWrap: 'anywhere',
            fontSize: { xs: '2rem', sm: '2.6rem' }
          }}
        >
          {formatCurrency(snapshot.netWorth, format.euro)}
        </Typography>
        {change.amount !== null && (
          <Stack direction='row' spacing={1} sx={{ alignItems: 'center', mt: 1, flexWrap: 'wrap' }}>
            <Chip
              size='small'
              label={`${change.amount > 0 ? '+' : ''}${format.euro(change.amount)}`}
              color={change.amount > 0 ? 'success' : change.amount < 0 ? 'error' : 'default'}
              variant='outlined'
            />
            {change.percentage !== null && (
              <Typography variant='body2' color='text.secondary'>
                {change.percentage > 0 ? '+' : ''}{change.percentage.toFixed(1)} % frente a la captura anterior
              </Typography>
            )}
          </Stack>
        )}
      </Box>
      <Divider />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Typography variant='body2' color='text.secondary'>Activos</Typography>
          <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(snapshot.totalAssets)}</Typography>
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <Typography variant='body2' color='text.secondary'>Pasivos</Typography>
          <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(snapshot.totalLiabilities)}</Typography>
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <Typography variant='body2' color='text.secondary'>Liquidez disponible</Typography>
          <Typography variant='h6' sx={{ fontWeight: 600 }}>{format.euro(snapshot.liquidity)}</Typography>
        </Grid>
      </Grid>
    </Stack>
  </MainCard>
)

export default WealthNetWorthCard
