import { Box, Grid, Grow } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import {
  WalletOutlined,
  SafetyOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined
} from '@ant-design/icons'
import { format } from 'utils'
import { type DashboardStats } from 'hooks'
import KpiCard from './KpiCard'
import SectionTitle from './SectionTitle'
import { trendChip } from '../utils/trendChip'

interface KpiSummaryProps {
  stats: DashboardStats
}

const KpiSummary = ({ stats }: KpiSummaryProps) => {
  const incomeTrend = trendChip(stats.monthlyTrend.income.current, stats.monthlyTrend.income.previous)
  const expensesTrend = trendChip(stats.monthlyTrend.expenses.current, stats.monthlyTrend.expenses.previous, true)

  return (
    <>
      <SectionTitle>Resumen</SectionTitle>

      <Grow in timeout={400}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title='Liquidez'
            value={format.euro(stats.totalBalance)}
            subtitle='Saldo de cuentas activas'
            icon={<WalletOutlined />}
            color='primary'
          />
        </Grid>
      </Grow>

      <Grow in timeout={500}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            component={RouterLink}
            to='/patrimonio'
            sx={{ display: 'block', color: 'inherit', textDecoration: 'none', borderRadius: 2, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 3 } }}
            aria-label='Consultar el detalle del patrimonio'
          >
            <KpiCard
              title='Patrimonio Neto'
              value={format.euro(stats.netWorth)}
              subtitle='Consultar situación patrimonial'
              icon={<SafetyOutlined />}
              color='success'
            />
          </Box>
        </Grid>
      </Grow>

      <Grow in timeout={650}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title='Ingresos del Mes'
            value={format.euro(stats.monthlyIncome)}
            subtitle='Mes actual'
            icon={<ArrowUpOutlined />}
            trend={incomeTrend}
            color='success'
          />
        </Grid>
      </Grow>

      <Grow in timeout={700}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title='Gastos del Mes'
            value={format.euro(stats.monthlyExpenses)}
            subtitle='Mes actual'
            icon={<ArrowDownOutlined />}
            trend={expensesTrend}
            color='error'
          />
        </Grid>
      </Grow>
    </>
  )
}

export default KpiSummary
