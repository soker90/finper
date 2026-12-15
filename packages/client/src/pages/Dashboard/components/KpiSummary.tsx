import { Grid, Grow } from '@mui/material'
import {
  WalletOutlined,
  SafetyOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  BankOutlined,
  FundOutlined,
  CreditCardOutlined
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
      <SectionTitle>Patrimonio</SectionTitle>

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
          <KpiCard
            title='Patrimonio Neto'
            value={format.euro(stats.netWorth)}
            subtitle='Cuentas + inversiones + pensiones − deudas'
            icon={<SafetyOutlined />}
            color='success'
          />
        </Grid>
      </Grow>

      <Grow in timeout={600}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title='Inversiones'
            value={format.euro(stats.investmentValue)}
            subtitle='Capital pendiente y rendimientos por cobrar'
            icon={<FundOutlined />}
            color='info'
          />
        </Grid>
      </Grow>

      <Grow in timeout={650}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title='Planes de pensiones'
            value={format.euro(stats.pensionValue)}
            subtitle='Valor actual de los planes'
            icon={<BankOutlined />}
            color='secondary'
          />
        </Grid>
      </Grow>

      <Grow in timeout={700}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title='Deudas'
            value={format.euro(stats.totalLiabilities)}
            subtitle='Préstamos, tarjetas y otras deudas'
            icon={<CreditCardOutlined />}
            color='error'
          />
        </Grid>
      </Grow>

      <SectionTitle>Mes actual</SectionTitle>

      <Grow in timeout={750}>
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

      <Grow in timeout={800}>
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
