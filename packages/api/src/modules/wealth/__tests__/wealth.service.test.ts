import { debtsService } from '../../debts/debts.service'
import { WealthService } from '../wealth.service'

describe('WealthService', () => {
  const snapshotRepository = {
    findByPeriod: jest.fn(),
    createIfMissing: jest.fn(data => ({ id: 'snapshot-1', ...data })),
    findHistory: jest.fn()
  }
  const dashboardRepository = {
    sumActiveAccountsBalance: jest.fn().mockReturnValue(1000),
    sumPendingLoans: jest.fn().mockReturnValue(200),
    sumPendingCreditCardDebt: jest.fn().mockReturnValue(30)
  }
  const investmentsService = {
    list: jest.fn().mockReturnValue([{
      _id: 'investment-1',
      name: 'Depósito',
      type: 'deposit',
      outstanding: 200,
      returnGenerated: 50,
      returnCollected: 10
    }])
  }
  const pensionPlansService = {
    getAggregateSummary: jest.fn().mockReturnValue({ total: 500 })
  }
  const stockService = {
    getStocks: jest.fn().mockResolvedValue([{
      ticker: 'ETF.MC',
      name: 'ETF',
      shares: 10,
      currentPrice: 30,
      currency: 'EUR',
      currentValue: 300
    }])
  }

  const service = new WealthService(
    snapshotRepository as any,
    dashboardRepository as any,
    investmentsService as any,
    pensionPlansService as any,
    stockService as any
  )

  beforeEach(() => {
    jest.clearAllMocks()
    snapshotRepository.findByPeriod.mockReturnValue(undefined)
    snapshotRepository.createIfMissing.mockImplementation(data => ({ id: 'snapshot-1', ...data }))
    investmentsService.list.mockReturnValue([{
      _id: 'investment-1', name: 'Depósito', type: 'deposit', outstanding: 200, returnGenerated: 50, returnCollected: 10
    }])
    dashboardRepository.sumActiveAccountsBalance.mockReturnValue(1000)
    dashboardRepository.sumPendingLoans.mockReturnValue(200)
    dashboardRepository.sumPendingCreditCardDebt.mockReturnValue(30)
    stockService.getStocks.mockResolvedValue([{
      ticker: 'ETF.MC', name: 'ETF', shares: 10, currentPrice: 30, currency: 'EUR', currentValue: 300
    }])
    jest.spyOn(debtsService, 'getDebts').mockReturnValue({
      from: [{ amount: 100 }],
      to: [{ amount: 50 }],
      debtsByPerson: []
    } as any)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('returns the existing monthly snapshot without recalculating it', async () => {
    const existing = { id: 'existing-snapshot', periodKey: '2026-12', netWorth: 1234 }
    snapshotRepository.findByPeriod.mockReturnValue(existing)

    await expect(service.getCurrent('eduardo')).resolves.toBe(existing)

    expect(snapshotRepository.createIfMissing).not.toHaveBeenCalled()
    expect(dashboardRepository.sumActiveAccountsBalance).not.toHaveBeenCalled()
    expect(stockService.getStocks).not.toHaveBeenCalled()
  })

  it('aggregates assets and liabilities without counting collected returns twice', async () => {
    const snapshot = await service.getCurrent('eduardo')

    expect(snapshotRepository.createIfMissing).toHaveBeenCalledWith(expect.objectContaining({
      liquidity: 1000,
      investmentCapital: 200,
      investmentPendingReturns: 40,
      investmentValue: 240,
      pensionValue: 500,
      stocksValue: 300,
      receivables: 100,
      debtsPayable: 50,
      loansPending: 200,
      creditCardDebt: 30,
      totalAssets: 2140,
      totalLiabilities: 280,
      netWorth: 1860,
      valuationComplete: true
    }))
    expect(snapshot.netWorth).toBe(1860)
    expect(JSON.parse(snapshot.breakdown).investments[0].id).toBe('investment-1')
  })

  it('reads local financial values before awaiting market quotes', async () => {
    let resolveStocks!: (positions: Array<{ ticker: string; name: string; shares: number; currentPrice: number; currentValue: number }>) => void
    stockService.getStocks.mockReturnValue(new Promise(resolve => { resolveStocks = resolve }))

    const snapshotPromise = service.getCurrent('eduardo')

    expect(debtsService.getDebts).toHaveBeenCalledWith('eduardo')
    expect(investmentsService.list).toHaveBeenCalledWith('eduardo')
    expect(pensionPlansService.getAggregateSummary).toHaveBeenCalledWith('eduardo')
    expect(dashboardRepository.sumActiveAccountsBalance).toHaveBeenCalledWith('eduardo')
    expect(dashboardRepository.sumPendingLoans).toHaveBeenCalledWith('eduardo')
    expect(dashboardRepository.sumPendingCreditCardDebt).toHaveBeenCalledWith('eduardo')

    resolveStocks([{ ticker: 'ETF.MC', name: 'ETF', shares: 10, currentPrice: 30, currentValue: 300 }])
    await snapshotPromise
  })

  it('keeps the local financial values captured before awaiting stock quotes', async () => {
    let resolveStocks!: (positions: Array<{ ticker: string; name: string; shares: number; currentPrice: number; currency: string; currentValue: number }>) => void
    const investment = {
      _id: 'investment-1',
      name: 'Depósito',
      type: 'deposit',
      outstanding: 200,
      returnGenerated: 50,
      returnCollected: 10
    }
    investmentsService.list.mockReturnValue([investment])
    stockService.getStocks.mockReturnValue(new Promise(resolve => { resolveStocks = resolve }))

    const snapshotPromise = service.getCurrent('eduardo')
    investment.outstanding = 900
    dashboardRepository.sumActiveAccountsBalance.mockReturnValue(50)

    resolveStocks([{
      ticker: 'ETF.MC',
      name: 'ETF',
      shares: 10,
      currentPrice: 30,
      currency: 'EUR',
      currentValue: 300
    }])

    const snapshot = await snapshotPromise
    expect(snapshot.investmentCapital).toBe(200)
    expect(snapshot.investmentValue).toBe(240)
    expect(snapshot.liquidity).toBe(1000)
    expect(JSON.parse(snapshot.breakdown).investments[0].outstanding).toBe(200)
  })

  it('retries an incomplete quote and persists the first complete monthly snapshot', async () => {
    stockService.getStocks
      .mockResolvedValueOnce([{
        ticker: 'ETF.MC', name: 'ETF', shares: 10, currentPrice: null, currency: null, currentValue: null
      }])
      .mockResolvedValueOnce([{
        ticker: 'ETF.MC', name: 'ETF', shares: 10, currentPrice: 30, currency: 'EUR', currentValue: 300
      }])

    const partial = await service.getCurrent('eduardo')
    expect(partial.valuationComplete).toBe(false)
    expect(snapshotRepository.createIfMissing).not.toHaveBeenCalled()

    const complete = await service.getCurrent('eduardo')
    expect(complete.valuationComplete).toBe(true)
    expect(snapshotRepository.createIfMissing).toHaveBeenCalledTimes(1)
    expect(snapshotRepository.createIfMissing).toHaveBeenCalledWith(expect.objectContaining({
      stocksValue: 300,
      netWorth: 1860
    }))
  })

  it('does not publish a net worth when any stock quote is unavailable', async () => {
    stockService.getStocks.mockResolvedValue([{
      ticker: 'ETF.MC',
      name: 'ETF',
      shares: 10,
      currentPrice: null,
      currency: null,
      currentValue: null
    }])

    const snapshot = await service.getCurrent('eduardo')

    expect(snapshotRepository.createIfMissing).not.toHaveBeenCalled()
    expect(snapshot).toEqual(expect.objectContaining({
      id: 'pending-' + snapshot.periodKey,
      stocksValue: null,
      valuationComplete: false,
      netWorth: null
    }))
  })

  it('retries stock quotes when the price is available but the currency is unknown', async () => {
    stockService.getStocks
      .mockResolvedValueOnce([{
        ticker: 'ETF.MC',
        name: 'ETF',
        shares: 10,
        currentPrice: 30,
        currency: null,
        currentValue: 300
      }])
      .mockResolvedValueOnce([{
        ticker: 'ETF.MC',
        name: 'ETF',
        shares: 10,
        currentPrice: 30,
        currency: 'EUR',
        currentValue: 300
      }])

    const provisional = await service.getCurrent('eduardo')

    expect(snapshotRepository.createIfMissing).not.toHaveBeenCalled()
    expect(provisional).toEqual(expect.objectContaining({
      id: 'pending-' + provisional.periodKey,
      stocksValue: null,
      valuationComplete: false,
      netWorth: null
    }))

    const complete = await service.getCurrent('eduardo')

    expect(complete.valuationComplete).toBe(true)
    expect(complete.netWorth).toBe(1860)
    expect(snapshotRepository.createIfMissing).toHaveBeenCalledTimes(1)
  })

  it('does not include stock quotes in other currencies in the EUR total', async () => {
    stockService.getStocks.mockResolvedValue([{
      ticker: 'AAPL',
      name: 'Apple',
      shares: 1,
      currentPrice: 200,
      currency: 'USD',
      currentValue: 200
    }])

    const snapshot = await service.getCurrent('eduardo')

    expect(snapshotRepository.createIfMissing).toHaveBeenCalledWith(expect.objectContaining({
      stocksValue: null,
      valuationComplete: false,
      netWorth: null
    }))
    expect(snapshot.id).toBe('snapshot-1')
  })

  it('uses zero as the stock value when there are no open positions', async () => {
    stockService.getStocks.mockResolvedValue([])

    const snapshot = await service.getCurrent('eduardo')

    expect(snapshotRepository.createIfMissing).toHaveBeenCalledWith(expect.objectContaining({
      stocksValue: 0,
      valuationComplete: true,
      netWorth: 1560
    }))
    expect(snapshot.netWorth).toBe(1560)
  })

  it('does not count more collected returns than generated returns', async () => {
    investmentsService.list.mockReturnValue([{
      id: 'investment-1',
      name: 'Depósito',
      type: 'deposit',
      outstanding: 200,
      returnGenerated: 10,
      returnCollected: 25
    }])

    await service.getCurrent('eduardo')

    expect(snapshotRepository.createIfMissing).toHaveBeenCalledWith(expect.objectContaining({
      investmentCapital: 200,
      investmentPendingReturns: 0,
      investmentValue: 200
    }))
  })

  it('delegates history queries to the repository', () => {
    const history = [{ id: 'snapshot-1' }]
    snapshotRepository.findHistory.mockReturnValue(history)

    expect(service.getHistory('eduardo')).toBe(history)
    expect(snapshotRepository.findHistory).toHaveBeenCalledWith('eduardo')
  })
})
