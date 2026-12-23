import { roundMoney } from '@soker90/finper-db'
import { debtsService } from '../debts/debts.service'
import { InvestmentsService } from '../investments/investments.service'
import { PensionPlansService } from '../pension-plans/pension-plans.service'
import { StockService } from '../stocks/stocks.service'

type WealthRepository = ReturnType<typeof import('./wealth.repository').createWealthRepository>
type DashboardRepository = ReturnType<typeof import('../dashboard/dashboard.repository').createDashboardRepository>

const getMadridPeriodKey = (date: Date): string => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit'
  }).formatToParts(date)
  const year = parts.find(part => part.type === 'year')!.value
  const month = parts.find(part => part.type === 'month')!.value
  return `${year}-${month}`
}

export class WealthService {
  constructor (
    private readonly repository: WealthRepository,
    private readonly dashboardRepository: DashboardRepository,
    private readonly investmentsService: InvestmentsService,
    private readonly pensionPlansService: PensionPlansService,
    private readonly stockService: StockService
  ) {}

  public async getCurrent (user: string) {
    const now = new Date()
    const periodKey = getMadridPeriodKey(now)
    const existing = this.repository.findByPeriod(user, periodKey)
    if (existing) return existing

    // Read every local value before awaiting market data. This prevents a bank
    // operation completed during the quote request from mixing old investment
    // totals with new account balances in the same immutable monthly snapshot.
    const debts = debtsService.getDebts(user)
    const investments = this.investmentsService.list(user).map(investment => ({ ...investment }))
    const pension = this.pensionPlansService.getAggregateSummary(user)
    const liquidity = this.dashboardRepository.sumActiveAccountsBalance(user)
    const investmentCapital = roundMoney(investments.reduce((sum, item) => sum + item.outstanding, 0))
    const investmentPendingReturns = roundMoney(investments.reduce(
      (sum, item) => sum + Math.max(item.returnGenerated - item.returnCollected, 0), 0
    ))
    const investmentValue = roundMoney(investmentCapital + investmentPendingReturns)
    const pensionValue = roundMoney(pension.total)
    const receivables = roundMoney(debts.from.reduce((sum, debt) => sum + debt.amount, 0))
    const debtsPayable = roundMoney(debts.to.reduce((sum, debt) => sum + debt.amount, 0))
    const loansPending = this.dashboardRepository.sumPendingLoans(user)
    const creditCardDebt = this.dashboardRepository.sumPendingCreditCardDebt(user)
    const totalLiabilities = roundMoney(debtsPayable + loansPending + creditCardDebt)

    // Quotes are the only remote part of the snapshot and must not delay the
    // local financial read above.
    const stockPositions = await this.stockService.getStocks(user)

    const hasMissingStockPrices = stockPositions.some(position => (
      position.currentValue === null || position.currency === null
    ))
    const hasUnsupportedStockCurrency = stockPositions.some(position => (
      position.currency !== null && position.currency !== 'EUR'
    ))
    const stocksValue = hasMissingStockPrices || hasUnsupportedStockCurrency
      ? null
      : roundMoney(stockPositions.reduce((sum, position) => sum + (position.currentValue ?? 0), 0))

    // If a quote is unavailable, keep the known subtotal but do not publish a
    // misleading net-worth figure as though every listed position were valued.
    const totalAssets = roundMoney(
      liquidity + investmentValue + pensionValue + receivables + (stocksValue ?? 0)
    )
    const valuationComplete = !hasMissingStockPrices && !hasUnsupportedStockCurrency
    const netWorth = valuationComplete ? roundMoney(totalAssets - totalLiabilities) : null

    const snapshot = {
      user,
      periodKey,
      capturedAt: now.getTime(),
      currency: 'EUR',
      liquidity,
      investmentValue,
      investmentCapital,
      investmentPendingReturns,
      pensionValue,
      stocksValue,
      receivables,
      debtsPayable,
      loansPending,
      creditCardDebt,
      totalAssets,
      totalLiabilities,
      netWorth,
      valuationComplete,
      breakdown: JSON.stringify({
        investments: investments.map(({ _id, name, type, outstanding, returnGenerated, returnCollected }) => ({
          id: _id, name, type, outstanding, returnGenerated, returnCollected
        })),
        stockPositions: stockPositions.map(({ ticker, name, shares, currentPrice, currency, currentValue }) => ({
          ticker, name, shares, currentPrice, currency, currentValue
        }))
      })
    }

    // Missing prices are transient and can be retried. A known quote in a
    // non-EUR currency is different: without an FX conversion it cannot be
    // included in an EUR total, so persist an explicitly partial monthly capture.
    if (hasMissingStockPrices) {
      return { ...snapshot, id: `pending-${periodKey}` }
    }

    return this.repository.createIfMissing(snapshot)
  }

  public getHistory (user: string) {
    return this.repository.findHistory(user)
  }
}
