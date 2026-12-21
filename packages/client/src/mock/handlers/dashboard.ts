import { http, HttpResponse } from 'msw'
import { faker } from '@faker-js/faker'
import { DashboardStats } from 'hooks/useDashboardStats'

const now = new Date()

const last6Months = Array.from({ length: 6 }, (_, i) => {
  const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1, // 1-indexed
    income: faker.number.float({ min: 1000, max: 3000, multipleOf: 0.01 }),
    expenses: faker.number.float({ min: 500, max: 2500, multipleOf: 0.01 })
  }
})

const currentMonth = last6Months[5]
const previousMonth = last6Months[4]

const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
const totalBalance = faker.number.float({ min: 5000, max: 50000, multipleOf: 0.01 })
const totalDebts = faker.number.float({ min: 0, max: 5000, multipleOf: 0.01 })
const totalCreditCardDebt = faker.number.float({ min: 0, max: 2000, multipleOf: 0.01 })
const totalLoansPending = faker.number.float({ min: 0, max: 5000, multipleOf: 0.01 })
const totalLiabilities = Math.round((totalDebts + totalLoansPending + totalCreditCardDebt) * 100) / 100
const investmentCapital = faker.number.float({ min: 0, max: 12000, multipleOf: 0.01 })
const investmentPendingReturns = faker.number.float({ min: 0, max: 3000, multipleOf: 0.01 })
const investmentValue = Math.round((investmentCapital + investmentPendingReturns) * 100) / 100
const pensionValue = faker.number.float({ min: 0, max: 10000, multipleOf: 0.01 })
const netWorth = Math.round((totalBalance + investmentValue + pensionValue - totalLiabilities) * 100) / 100

const DASHBOARD_STATS_DATA: DashboardStats = {
  totalBalance,
  totalDebts,
  totalCreditCardDebt,
  totalLiabilities,
  investmentValue,
  investmentCapital,
  investmentPendingReturns,
  pensionValue,
  netWorth,
  monthlyIncome: currentMonth.income,
  monthlyExpenses: currentMonth.expenses,
  savingsRate: faker.number.float({ min: 0, max: 100, multipleOf: 0.01 }),
  topExpenseCategories: Array.from({ length: 5 }, () => ({
    name: faker.commerce.department(),
    amount: faker.number.float({ min: 50, max: 500, multipleOf: 0.01 })
  })),
  topStores: Array.from({ length: 5 }, () => ({
    name: faker.company.name(),
    amount: faker.number.float({ min: 30, max: 400, multipleOf: 0.01 })
  })),
  monthlyTrend: {
    income: { current: currentMonth.income, previous: previousMonth.income },
    expenses: { current: currentMonth.expenses, previous: previousMonth.expenses }
  },
  last6Months,
  dailyAvgExpense: faker.number.float({ min: 20, max: 100, multipleOf: 0.01 }),
  projectedMonthlyExpense: faker.number.float({ min: 600, max: 3000, multipleOf: 0.01 }),
  cashRunwayMonths: faker.number.float({ min: 1, max: 24, multipleOf: 0.1 }),
  expenseVelocity: {
    currentMonth: Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      amount: faker.number.float({ min: 0, max: 2000, multipleOf: 0.01 })
    })),
    previousMonth: Array.from({ length: new Date(now.getFullYear(), now.getMonth(), 0).getDate() }, (_, i) => ({
      day: i + 1,
      amount: faker.number.float({ min: 0, max: 2000, multipleOf: 0.01 })
    }))
  },
  pension: {
    employeeAmount: faker.number.float({ min: 1000, max: 10000, multipleOf: 0.01 }),
    companyAmount: faker.number.float({ min: 500, max: 5000, multipleOf: 0.01 }),
    total: pensionValue,
    transactions: Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
      return {
        date: d.getTime(),
        employeeAmount: faker.number.float({ min: 100, max: 500, multipleOf: 0.01 }),
        employeeUnits: faker.number.float({ min: 1, max: 10, multipleOf: 0.0001 }),
        companyAmount: faker.number.float({ min: 50, max: 250, multipleOf: 0.01 }),
        companyUnits: faker.number.float({ min: 0.5, max: 5, multipleOf: 0.0001 }),
        value: faker.number.float({ min: 10, max: 50, multipleOf: 0.01 })
      }
    })
  },
  pensionReturnPct: faker.number.float({ min: 0, max: 10, multipleOf: 0.01 }),
  budgetAdherencePct: faker.number.float({ min: 50, max: 100, multipleOf: 0.01 }),
  healthScore: {
    total: faker.number.int({ min: 30, max: 95 }),
    savingsRate: faker.number.int({ min: 0, max: 100 }),
    debtRatio: faker.number.int({ min: 0, max: 100 }),
    budgetAdherence: faker.number.int({ min: 0, max: 100 }),
    cashRunway: faker.number.int({ min: 0, max: 100 }),
    pensionReturn: faker.number.int({ min: 0, max: 100 })
  },
  insights: faker.helpers.arrayElements([
    { type: 'warning' as const, title: 'Gasto disparado', message: '🔴 Has gastado 450.00€ en Restaurantes este mes, un 35% más que tu media habitual.' },
    { type: 'critical' as const, title: 'Presupuesto en riesgo', message: '⚠️ A tu ritmo actual, agotarás tu presupuesto de Supermercado en 5 días.' },
    { type: 'success' as const, title: '¡Racha de ahorro!', message: '✅ ¡Buen trabajo! Has mantenido tu Tasa de Ahorro por encima del 20% durante 4 meses seguidos.' },
    { type: 'info' as const, title: 'Consejo', message: 'Revisa tus gastos recurrentes para optimizar tu presupuesto.' }
  ], { min: 0, max: 3 })
}

export const dashboardHandlers = [
  http.get('/dashboard/stats', () => {
    return HttpResponse.json(DASHBOARD_STATS_DATA)
  })
]
