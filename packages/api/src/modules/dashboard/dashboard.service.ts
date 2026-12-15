import { roundMoney } from '@soker90/finper-db'
import { db } from '../../db'
import { debtsService } from '../debts/debts.service'
import { createInvestmentsRepository } from '../investments/investments.repository'
import { InvestmentsService } from '../investments/investments.service'
import { createPensionPlansRepository } from '../pension-plans/pension-plans.repository'
import { PensionPlansService } from '../pension-plans/pension-plans.service'
import { computeHealthScore, computeBudgetAdherence, computeHistoricalSavingsRate } from './utils/health-score'
import { computeFilteredAvgMonthlyExpense } from './utils/cash-runway'
import { generateInsights } from './utils/insights'
import type { DashboardStatsResult, DailyExpense, PensionSummary } from './dashboard.types'

type IDashboardRepository = ReturnType<typeof import('./dashboard.repository').createDashboardRepository>

/** Construye el array acumulado de gasto diario a partir de un mapa día→importe. */
const buildCumulativeDailyExpenses = (dailyMap: Map<number, number>, daysInMonth: number): DailyExpense[] => {
  const result: DailyExpense[] = []
  let cumulative = 0
  for (let d = 1; d <= daysInMonth; d++) {
    cumulative += dailyMap.get(d) ?? 0
    result.push({ day: d, amount: roundMoney(cumulative) })
  }
  return result
}

export class DashboardService {
  constructor (private repository: IDashboardRepository) {}

  getStats ({ user }: { user: string }): DashboardStatsResult {
    const pensionPlansService = new PensionPlansService(createPensionPlansRepository(db))
    const investmentsService = new InvestmentsService(createInvestmentsRepository(db))
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth() // 0-indexed
    const previousMonth = currentMonth === 0 ? 11 : currentMonth - 1
    const previousYear = currentMonth === 0 ? currentYear - 1 : currentYear

    const currentMonthStart = new Date(currentYear, currentMonth, 1).getTime()
    const currentMonthEnd = new Date(currentYear, currentMonth + 1, 1).getTime()
    const previousMonthStart = new Date(previousYear, previousMonth, 1).getTime()
    const previousMonthEnd = new Date(currentYear, currentMonth, 1).getTime()
    const last3MonthsStart = new Date(currentYear, currentMonth - 3, 1).getTime()
    const last6MonthsStart = new Date(currentYear, currentMonth - 5, 1).getTime()

    const repo = this.repository

    const debtsResult = debtsService.getDebts(user)
    const pensionData = pensionPlansService.getAggregateSummary(user)
    const investments = investmentsService.list(user)
    const investmentValue = roundMoney(investments.reduce((total, investment) => {
      const pendingReturns = Math.max(investment.returnGenerated - investment.returnCollected, 0)
      return total + investment.outstanding + pendingReturns
    }, 0))
    const pensionValue = roundMoney(pensionData.total)

    // Agregaciones (SQLite, síncronas)
    const totalBalance = repo.sumActiveAccountsBalance(user)
    const totalLoansPending = repo.sumPendingLoans(user)
    const totalCreditCardDebt = repo.sumPendingCreditCardDebt(user)
    const currentMonthAgg = repo.monthIncomeExpenses(user, currentMonthStart, currentMonthEnd)
    const previousMonthAgg = repo.monthIncomeExpenses(user, previousMonthStart, previousMonthEnd)
    const last6MonthsAgg = repo.last6MonthsSummary(user, last6MonthsStart, currentMonthEnd)
    const currentVelocityAgg = repo.dailyExpenses(user, currentMonthStart, currentMonthEnd)
    const previousVelocityAgg = repo.dailyExpenses(user, previousMonthStart, previousMonthEnd)
    const topCategoriesAgg = repo.topExpenseCategories(user, currentMonthStart, currentMonthEnd)
    const topStoresAgg = repo.topExpenseStores(user, currentMonthStart, currentMonthEnd)
    const realExpensesAgg = repo.realExpenses(user, currentMonthStart, currentMonthEnd)
    const currentMonthByCategoryAgg = repo.currentMonthByCategory(user, currentMonthStart, currentMonthEnd)
    const last3MonthsByCategoryAgg = repo.last3MonthsAvgByCategory(user, last3MonthsStart, currentMonthEnd)
    const last3MonthsTransactionsAgg = repo.last3MonthsTransactions(user, last3MonthsStart, currentMonthStart)
    const currentBudgetsAgg = repo.currentBudgets(user, currentYear, currentMonth + 1)

    // Debts
    const totalOwed = debtsResult.to.reduce((sum: number, d: any) => sum + d.amount, 0)
    const totalReceiv = debtsResult.from.reduce((sum: number, d: any) => sum + d.amount, 0)
    const totalDebts = roundMoney(totalOwed)
    const totalReceivable = roundMoney(totalReceiv)

    const totalLiabilities = roundMoney(totalDebts + totalLoansPending + totalCreditCardDebt)
    const netWorth = roundMoney(totalBalance + investmentValue + pensionValue - totalLiabilities + totalReceivable)

    const monthlyIncome = roundMoney(currentMonthAgg.income)
    const monthlyExpenses = roundMoney(currentMonthAgg.expenses)
    const prevIncome = roundMoney(previousMonthAgg.income)
    const prevExpenses = roundMoney(previousMonthAgg.expenses)

    const savingsRate = monthlyIncome > 0
      ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 10000) / 100
      : 0

    const historicalSavingsRate = computeHistoricalSavingsRate({
      last6Months: last6MonthsAgg,
      currentMonthIndex: currentMonth,
      currentYear,
      fallback: savingsRate
    })

    // Expense velocity
    const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    const daysInPreviousMonth = new Date(previousYear, previousMonth + 1, 0).getDate()

    const currentVelocityMap = new Map<number, number>(currentVelocityAgg.map(e => [e._id, e.amount]))
    const previousVelocityMap = new Map<number, number>(previousVelocityAgg.map(e => [e._id, e.amount]))

    const expenseVelocity = {
      currentMonth: buildCumulativeDailyExpenses(currentVelocityMap, daysInCurrentMonth),
      previousMonth: buildCumulativeDailyExpenses(previousVelocityMap, daysInPreviousMonth)
    }

    const dayOfMonth = now.getDate()
    const dailyAvgExpense = dayOfMonth > 0 ? roundMoney(monthlyExpenses / dayOfMonth) : 0
    const projectedMonthlyExpense = roundMoney(dailyAvgExpense * daysInCurrentMonth)

    const filteredAvgMonthlyExpense = computeFilteredAvgMonthlyExpense(last3MonthsTransactionsAgg, monthlyExpenses)
    const cashRunwayMonths = filteredAvgMonthlyExpense > 0
      ? Math.round((totalBalance / filteredAvgMonthlyExpense) * 10) / 10
      : 0

    const topExpenseCategories = topCategoriesAgg.filter(c => c.amount > 0)
    const topStores = topStoresAgg.filter(s => s.amount > 0)

    // Pension
    let pension: PensionSummary | null = null
    let pensionReturnPct = 0
    if (pensionData && pensionData.transactions.length > 0) {
      const pensionTotal = pensionData.total
      const pensionContributed = pensionData.amount
      pensionReturnPct = pensionContributed > 0
        ? Math.round(((pensionTotal - pensionContributed) / pensionContributed) * 10000) / 100
        : 0
      pension = {
        employeeAmount: roundMoney(pensionData.employeeAmount),
        companyAmount: roundMoney(pensionData.companyAmount),
        total: roundMoney(pensionTotal),
        transactions: pensionData.transactions
      }
    }

    // Budget adherence
    const totalBudgetAmount = currentBudgetsAgg.reduce((sum, b) => sum + b.amount, 0)
    const budgetAdherencePct = computeBudgetAdherence(realExpensesAgg, totalBudgetAmount, prevExpenses)

    // Health Score
    const healthScore = computeHealthScore(
      historicalSavingsRate,
      totalDebts + totalLoansPending + totalCreditCardDebt,
      totalBalance,
      budgetAdherencePct,
      cashRunwayMonths,
      pensionReturnPct
    )

    // Insights
    const insights = generateInsights({
      currentMonthByCategory: currentMonthByCategoryAgg,
      last3MonthsByCategory: last3MonthsByCategoryAgg,
      budgets: currentBudgetsAgg,
      dayOfMonth,
      daysInMonth: daysInCurrentMonth,
      last6Months: last6MonthsAgg
    })

    return {
      totalBalance,
      totalDebts,
      totalLoansPending,
      totalCreditCardDebt,
      totalLiabilities,
      investmentValue,
      pensionValue,
      netWorth,
      monthlyIncome,
      monthlyExpenses,
      savingsRate,
      monthlyTrend: {
        income: { current: monthlyIncome, previous: prevIncome },
        expenses: { current: monthlyExpenses, previous: prevExpenses }
      },
      last6Months: last6MonthsAgg,
      expenseVelocity,
      dailyAvgExpense,
      projectedMonthlyExpense,
      cashRunwayMonths,
      topExpenseCategories,
      topStores,
      pension,
      pensionReturnPct,
      budgetAdherencePct,
      healthScore,
      insights
    }
  }
}
