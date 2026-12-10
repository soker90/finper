import { InvestmentsService } from '../investments.service'

const investment = { id: 'investment-1', name: 'Depósito', type: 'deposit', startDate: 100, status: 'active', notes: null, user: 'user' }
const createRepository = (overrides = {}) => ({
  list: jest.fn().mockReturnValue([investment]),
  find: jest.fn().mockReturnValue(investment),
  operations: jest.fn().mockReturnValue([
    { id: 'op-contribution', type: 'contribution', amount: 1000, transactionId: 'tx-contribution' },
    { id: 'op-recovery', type: 'capital_recovery', amount: 250, transactionId: 'tx-recovery' },
    { id: 'op-generated', type: 'return_generated', amount: 80, transactionId: null },
    { id: 'op-collected', type: 'return_collected', amount: 50, transactionId: 'tx-income' }
  ]),
  create: jest.fn().mockReturnValue(investment),
  updateInvestment: jest.fn().mockReturnValue(investment),
  deleteInvestment: jest.fn(),
  addOperation: jest.fn().mockImplementation((data) => data),
  findOperation: jest.fn().mockReturnValue({ id: 'op-generated', investmentId: 'investment-1', type: 'return_generated', amount: 80, date: 200, transactionId: null }),
  updateOperation: jest.fn().mockImplementation((_id, _investmentId, _user, data) => data),
  deleteOperation: jest.fn(),
  getSettings: jest.fn().mockReturnValue({ categoryId: 'category-1' }),
  setSettings: jest.fn(),
  findCategory: jest.fn(),
  findTransaction: jest.fn(),
  hasSplits: jest.fn().mockReturnValue(false),
  operationsByTransaction: jest.fn().mockReturnValue([]),
  matchingTransactions: jest.fn().mockReturnValue([]),
  ...overrides
})

describe('InvestmentsService', () => {
  it('calculates contributed, recovered, outstanding and returns separately', () => {
    const service = new InvestmentsService(createRepository() as any)
    expect(service.detail('investment-1', 'user')).toMatchObject({ contributed: 1000, recovered: 250, outstanding: 750, returnGenerated: 80, returnCollected: 50 })
  })

  it('requires a movement for capital contributions and recoveries', () => {
    const service = new InvestmentsService(createRepository() as any)
    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 100, date: 200, user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'Selecciona un movimiento bancario para esta operación' }) }))
    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'capital_recovery', amount: 100, date: 200, user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'Selecciona un movimiento bancario para esta operación' }) }))
  })

  it('requires an income movement for collected returns', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue({ id: 'tx', amount: 50, date: 1234, type: 'not_computable', categoryId: 'category-1', yieldId: null }) })
    const service = new InvestmentsService(repository as any)
    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'return_collected', amount: 50, date: 200, transactionId: 'tx', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El tipo o la categoría del movimiento no coincide con la operación' }) }))
  })

  it('uses the full movement amount and its date for a contribution', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue({ id: 'tx', amount: 300, date: 1234, type: 'not_computable', categoryId: 'category-1', yieldId: null }) })
    const service = new InvestmentsService(repository as any)
    service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 300, date: 9999, transactionId: 'tx', user: 'user' })
    expect(repository.addOperation).toHaveBeenCalledWith(expect.objectContaining({ amount: 300, date: 1234, transactionId: 'tx' }))
  })

  it('rejects partial movement allocations and movements already linked to another operation', () => {
    const repository = createRepository({
      findTransaction: jest.fn().mockReturnValue({ id: 'tx', amount: 300, date: 1234, type: 'not_computable', categoryId: 'category-1', yieldId: null }),
      operationsByTransaction: jest.fn().mockReturnValue([{ amount: 100, investmentId: 'investment-1' }])
    })
    const service = new InvestmentsService(repository as any)
    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 200, date: 9999, transactionId: 'tx', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El movimiento no está disponible para vincular' }) }))
    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 300, date: 9999, transactionId: 'tx', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El movimiento no está disponible para vincular' }) }))
  })

  it('rejects amounts different from the full bank movement', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue({ id: 'tx', amount: 300, date: 1234, type: 'not_computable', categoryId: 'category-1', yieldId: null }) })
    const service = new InvestmentsService(repository as any)
    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 200, date: 9999, transactionId: 'tx', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El importe debe coincidir con el movimiento bancario' }) }))
  })

  it('allows generated returns without movements but rejects linking them', () => {
    const service = new InvestmentsService(createRepository() as any)
    expect(service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 50, date: 200, user: 'user' })).toMatchObject({ type: 'return_generated', amount: 50 })
    expect(() => service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 50, date: 200, transactionId: 'tx', user: 'user' })).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'El rendimiento generado no se vincula a movimientos bancarios' }) }))
  })

  it('only links collected returns to income movements', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue({ id: 'tx', amount: 50, date: 1234, type: 'income', categoryId: 'income-category', yieldId: null }) })
    const service = new InvestmentsService(repository as any)
    service.addOperation({ investmentId: 'investment-1', type: 'return_collected', amount: 50, date: 200, transactionId: 'tx', user: 'user' })
    expect(repository.addOperation).toHaveBeenCalledWith(expect.objectContaining({ amount: 50, date: 1234, transactionId: 'tx' }))
  })

  it('prevents deleting a contribution while recovered capital depends on it', () => {
    const repository = createRepository({
      findOperation: jest.fn().mockReturnValue({ id: 'op-contribution', investmentId: 'investment-1', type: 'contribution', amount: 1000, transactionId: 'tx' }),
      operations: jest.fn().mockReturnValue([{ id: 'op-contribution', type: 'contribution', amount: 100 }, { id: 'op-recovery', type: 'capital_recovery', amount: 100 }])
    })
    const service = new InvestmentsService(repository as any)
    expect(() => service.deleteOperation('investment-1', 'op-contribution', 'user')).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message: 'No se puede eliminar: existen recuperaciones de este capital' }) }))
  })

  it('allows editing generated returns and deleting their records without affecting bank movements', () => {
    const repository = createRepository()
    const service = new InvestmentsService(repository as any)
    service.editOperation('investment-1', 'op-generated', 'user', { amount: 90, notes: 'Corrección' })
    expect(repository.updateOperation).toHaveBeenCalledWith('op-generated', 'investment-1', 'user', expect.objectContaining({ amount: 90, notes: 'Corrección' }))
    service.deleteOperation('investment-1', 'op-generated', 'user')
    expect(repository.deleteOperation).toHaveBeenCalledWith('op-generated', 'investment-1', 'user')
  })
})
