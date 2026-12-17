import { Grid, Grow, Stack, Typography, Divider } from '@mui/material'
import { type DashboardStats } from 'hooks'
import { type Account, type Budget } from 'types'
import { format } from 'utils'
import SectionTitle from '../SectionTitle'
import BudgetCard from './BudgetCard'
import AccountsPieChart from './AccountsPieChart'
import { BudgetCardSkeleton, PieChartSkeleton } from '../DashboardStates'
import MainCard from 'components/MainCard'
import { hoverCardSx } from '../shared'

interface BudgetSectionProps {
  stats: DashboardStats
  accounts: Account[]
  accountsLoading: boolean
  budgetExpenses: Budget[]
  budgetIncomes: Budget[]
  totalsExpenses: Budget
  totalsIncomes: Budget
  budgetLoading: boolean
  chartColors: string[]
  isMobile: boolean
}

const BudgetSection = ({
  accounts,
  accountsLoading,
  budgetExpenses,
  budgetIncomes,
  totalsExpenses,
  totalsIncomes,
  budgetLoading,
  chartColors,
  isMobile
}: BudgetSectionProps) => {
  const rankedAccounts = [...accounts]
    .filter(account => account.balance > 0)
    .sort((a, b) => b.balance - a.balance)

  return (
    <>
      <SectionTitle>Presupuesto y distribución</SectionTitle>

      {budgetLoading
        ? (
          <>
            <BudgetCardSkeleton />
            <BudgetCardSkeleton />
          </>
          )
        : (
          <>
            <BudgetCard
              title='Presupuesto gastos'
              budgetItems={budgetExpenses}
              totals={totalsExpenses}
              emptyMessage='Sin presupuesto de gastos'
              allowOver
              chipColor={(real, estimated) => real > estimated ? 'error' : 'success'}
              growTimeout={1100}
            />

            <BudgetCard
              title='Presupuesto ingresos'
              budgetItems={budgetIncomes}
              totals={totalsIncomes}
              emptyMessage='Sin presupuesto de ingresos'
              chipColor={(real, estimated) => real >= estimated ? 'success' : 'warning'}
              growTimeout={1150}
            />
          </>
          )}

      <Grow in timeout={1200}>
        <Grid size={{ xs: 12, md: 6 }}>
          {accountsLoading
            ? (
              <MainCard title='Distribución por cuentas' sx={hoverCardSx}>
                <PieChartSkeleton height={isMobile ? 280 : 270} />
              </MainCard>
              )
            : (
              <AccountsPieChart accounts={accounts} chartColors={chartColors} isMobile={isMobile} />
              )}
        </Grid>
      </Grow>

      <Grow in timeout={1250}>
        <Grid size={{ xs: 12, md: 6 }}>
          <MainCard title='Saldo por cuenta' sx={{ ...hoverCardSx, height: '100%' }}>
            {accountsLoading
              ? <Stack spacing={2}>{[1, 2, 3].map(item => <PieChartSkeleton key={item} height={24} />)}</Stack>
              : rankedAccounts.length > 0
                ? (
                  <Stack spacing={1.5}>
                    {rankedAccounts.slice(0, 6).map((account, index) => (
                      <Stack key={account.id} spacing={0.5}>
                        <Stack direction='row' justifyContent='space-between' alignItems='center'>
                          <Typography variant='body2' noWrap>{account.name}</Typography>
                          <Typography variant='body2' fontWeight={600}>{format.euro(account.balance)}</Typography>
                        </Stack>
                        <Divider />
                      </Stack>
                    ))}
                    {rankedAccounts.length > 6 && (
                      <Typography variant='caption' color='textSecondary'>
                        Y {rankedAccounts.length - 6} cuentas más
                      </Typography>
                    )}
                  </Stack>
                  )
                : <Typography variant='body2' color='textSecondary'>Sin cuentas con saldo positivo</Typography>}
          </MainCard>
        </Grid>
      </Grow>
    </>
  )
}

export default BudgetSection
