import { type ReactNode } from 'react'
import { Stack, Typography, Avatar, Divider } from '@mui/material'
import MainCard from 'components/MainCard'
import { hoverCardSx } from './shared'

interface KpiCardProps {
  title: string
  value: string
  subtitle?: string
  icon: ReactNode
  trend?: ReactNode
  footer?: ReactNode
  color?: string
  testId?: string
}

const KpiCard = ({ title, value, subtitle, icon, trend, footer, color = 'primary', testId }: KpiCardProps) => (
  <MainCard contentSX={{ p: 2.25, height: '100%' }} sx={{ ...hoverCardSx, height: '100%' }} data-testid={testId}>
    <Stack spacing={0.75} sx={{ height: '100%', minHeight: 104 }}>
      <Stack
        direction='row'
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <Typography variant='body1' color='textSecondary'>
          {title}
        </Typography>
        <Avatar sx={{ bgcolor: `${color}.lighter`, color: `${color}.main`, width: 36, height: 36 }}>
          {icon}
        </Avatar>
      </Stack>
      <Stack
        direction='row' sx={{
          alignItems: 'center'
        }}
      >
        <Typography variant='h4'>{value}</Typography>
        {trend}
      </Stack>
      {subtitle && <Typography variant='body2' color='textSecondary'>{subtitle}</Typography>}
      {footer && (
        <>
          <Divider sx={{ my: 0.5 }} />
          <Stack sx={{ mt: 'auto' }}>{footer}</Stack>
        </>
      )}
    </Stack>
  </MainCard>
)

export default KpiCard
