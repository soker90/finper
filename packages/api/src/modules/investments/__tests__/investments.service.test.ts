import { InvestmentsService } from '../investments.service'

const investment = { id: 'investment-1', name: 'Depósito', type: 'deposit', startDate: 100, status: 'active', notes: null, user: 'user' }
const createRepository = (overrides = {}) => ({
  list: jest.fn().mockReturnValue([investment]),
  find: jest.fn().mockReturnValue(investment),
  operations: jest.fn().mockReturnValue([
    { type: 'contribution', amount: 1000 },
    { type: 'capital_recovery', amount: 250 },
    { type: 'return_generated', amount: 80 },
    { type: 'return_collected', amount: 50 }
  ]),
  create: jest.fn().mockReturnValue(investment),
  addOperation: jest.fn().mockImplementation((data) => data),
  getSettings: jest.fn().mockReturnValue(null),
  setSettings: jest.fn(),
  findCategory: jest.fn(),
  findTransaction: jest.fn(),
  hasSplits: jest.fn().mockReturnValue(false),
  operationsByTransaction: jest.fn().mockReturnValue([]),
  ...overrides
})

describe('InvestmentsService', () => {
  it('calculates contributed, recovered, outstanding and returns separately', () => {
    const service = new InvestmentsService(createRepository() as any)

    expect(service.detail('investment-1', 'user')).toMatchObject({
      contributed: 1000,
      recovered: 250,
      outstanding: 750,
      returnGenerated: 80,
      returnCollected: 50
    })
  })

  it('does not allow recovering more capital than outstanding', () => {
    const service = new InvestmentsService(createRepository() as any)

    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'capital_recovery', amount: 751, date: 200, user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'La recuperación supera el capital pendiente' }) }))
  })

  it('uses the bank transaction date and allows an explicit partial distribution', () => {
    const repository = createRepository({
      findTransaction: jest.fn().mockReturnValue({ id: 'transaction-1', amount: 300, date: 1234, type: 'not_computable', categoryId: 'category-1', yieldId: null }),
      getSettings: jest.fn().mockReturnValue({ categoryId: 'category-1', yieldId: null })
    })
    const service = new InvestmentsService(repository as any)

    service.addOperation({ investmentId: 'investment-1', type: 'capital_recovery', amount: 200, date: 9999, transactionId: 'transaction-1', user: 'user' })

    expect(repository.addOperation).toHaveBeenCalledWith(expect.objectContaining({ amount: 200, date: 1234, transactionId: 'transaction-1' }))
  })

  it('rejects a distribution that exceeds the bank movement amount', () => {
    const repository = createRepository({
      findTransaction: jest.fn().mockReturnValue({ id: 'transaction-1', amount: 300, date: 1234, type: 'not_computable', categoryId: 'category-1', yieldId: null }),
      getSettings: jest.fn().mockReturnValue({ categoryId: 'category-1', yieldId: null }),
      operationsByTransaction: jest.fn().mockReturnValue([{ amount: 250, investmentId: 'investment-1' }])
    })
    const service = new InvestmentsService(repository as any)

    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'capital_recovery', amount: 51, date: 9999, transactionId: 'transaction-1', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El movimiento no es válido o la distribución supera su importe' }) }))
  })

  it('does not link generated returns to bank movements', () => {
    const service = new InvestmentsService(createRepository() as any)

    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 50, date: 200, transactionId: 'transaction-1', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El rendimiento generado no se vincula a movimientos bancarios' }) }))
  })

  it('only links collected returns to the configured non-computable category or income movements', () => {
    const repository = createRepository({
      findTransaction: jest.fn().mockReturnValue({ id: 'transaction-1', amount: 50, date: 1234, type: 'not_computable', categoryId: 'other-category', yieldId: null }),
      getSettings: jest.fn().mockReturnValue({ categoryId: 'category-1' })
    })
    const service = new InvestmentsService(repository as any)

    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'return_collected', amount: 50, date: 200, transactionId: 'transaction-1', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El tipo o la categoría del movimiento no coincide con la operación' }) }))
  })

  it('rejects categories that are not owned by the user or not non-computable', () => {
    const repository = createRepository({ findCategory: jest.fn().mockReturnValue({ id: 'category-1', type: 'expense' }) })
    const service = new InvestmentsService(repository as any)

    expect(() => service.setSettings('category-1', 'user')).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'Selecciona una categoría no computable' }) }))
    expect(repository.setSettings).not.toHaveBeenCalled()
  })
})
