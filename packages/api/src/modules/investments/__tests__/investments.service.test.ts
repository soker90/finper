import { InvestmentsService } from '../investments.service'

const investment = { id: 'investment-1', name: 'Depósito', type: 'deposit', startDate: 100, status: 'active', notes: null, user: 'user' }
const transaction = (overrides = {}) => ({ id: 'transaction-1', amount: 100, date: 1234, type: 'not_computable', categoryId: 'category-1', yieldId: null, ...overrides })
const operation = (overrides = {}) => ({ id: 'operation-1', investmentId: 'investment-1', type: 'return_generated', amount: 80, date: 200, transactionId: null, ...overrides })
const createRepository = (overrides = {}) => ({
  list: jest.fn().mockReturnValue([investment]),
  find: jest.fn().mockReturnValue(investment),
  operations: jest.fn().mockReturnValue([
    { id: 'op-contribution', type: 'contribution', amount: 1000, transactionId: 'tx-contribution' },
    { id: 'op-recovery', type: 'capital_recovery', amount: 250, transactionId: 'tx-recovery' },
    { id: 'op-generated', type: 'return_generated', amount: 80, transactionId: null },
    { id: 'op-collected', type: 'return_collected', amount: 50, transactionId: 'tx-income' }
  ]),
  operationsForUser: jest.fn().mockReturnValue([
    { id: 'op-contribution', investmentId: 'investment-1', type: 'contribution', amount: 1000, transactionId: 'tx-contribution' },
    { id: 'op-recovery', investmentId: 'investment-1', type: 'capital_recovery', amount: 250, transactionId: 'tx-recovery' },
    { id: 'op-generated', investmentId: 'investment-1', type: 'return_generated', amount: 80, transactionId: null },
    { id: 'op-collected', investmentId: 'investment-1', type: 'return_collected', amount: 50, transactionId: 'tx-income' }
  ]),
  create: jest.fn().mockReturnValue(investment),
  updateInvestment: jest.fn().mockReturnValue(investment),
  deleteInvestment: jest.fn(),
  addOperation: jest.fn().mockImplementation((data) => data),
  findOperation: jest.fn().mockReturnValue(operation()),
  updateOperation: jest.fn().mockImplementation((_id, _investmentId, _user, data) => data),
  deleteOperation: jest.fn(),
  getSettings: jest.fn().mockReturnValue({ categoryId: 'category-1' }),
  setSettings: jest.fn().mockReturnValue({ categoryId: 'category-1' }),
  deleteSettings: jest.fn(),
  findCategory: jest.fn().mockReturnValue({ id: 'category-1', type: 'not_computable' }),
  findTransaction: jest.fn().mockReturnValue(transaction()),
  hasSplits: jest.fn().mockReturnValue(false),
  operationsByTransaction: jest.fn().mockReturnValue([]),
  matchingTransactions: jest.fn().mockReturnValue([transaction()]),
  ...overrides
})
const expectError = (callback: () => unknown, message: string) => {
  expect(callback).toThrow(expect.objectContaining({ payload: expect.objectContaining({ message }) }))
}

describe('InvestmentsService', () => {
  it('lists investments with their calculated details', () => {
    const repository = createRepository()
    const result = new InvestmentsService(repository as any).list('user')
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ _id: 'investment-1', outstanding: 750 })
  })

  it('normalizes monetary values to cents without floating-point drift', () => {
    const repository = createRepository({
      operations: jest.fn().mockReturnValue([
        { id: 'one', type: 'contribution', amount: 0.1 },
        { id: 'two', type: 'contribution', amount: 0.2 }
      ]),
      findTransaction: jest.fn().mockReturnValue(transaction({ amount: 0.3 }))
    })
    const service = new InvestmentsService(repository as any)
    expect(service.detail('investment-1', 'user')).toMatchObject({ contributed: 0.3, outstanding: 0.3 })
    service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 0.1 + 0.2, date: 1, transactionId: 'transaction-1', user: 'user' })
    expect(repository.addOperation).toHaveBeenCalledWith(expect.objectContaining({ amount: 0.3 }))
  })

  it('calculates contributed, recovered, outstanding and returns separately', () => {
    const service = new InvestmentsService(createRepository() as any)
    expect(service.detail('investment-1', 'user')).toMatchObject({ contributed: 1000, recovered: 250, outstanding: 750, returnGenerated: 80, returnCollected: 50 })
  })

  it('returns null for an investment outside the user scope', () => {
    const service = new InvestmentsService(createRepository({ find: jest.fn().mockReturnValue(null) }) as any)
    expect(service.detail('investment-1', 'other-user')).toBeNull()
  })

  it('creates investments with valid data and rejects invalid data', () => {
    const repository = createRepository()
    const service = new InvestmentsService(repository as any)
    service.create({ name: ' Fondo ', type: 'fund', startDate: 100, user: 'user' })
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ name: ' Fondo ', type: 'fund' }))
    expectError(() => service.create({ name: ' ', type: 'fund', startDate: 100, user: 'user' }), 'Datos de inversión no válidos')
    expectError(() => service.create({ name: 'Fondo', type: 'unknown', startDate: 100, user: 'user' }), 'Datos de inversión no válidos')
    expectError(() => service.create({ name: 'Fondo', type: 'fund', startDate: Number.NaN, user: 'user' }), 'Datos de inversión no válidos')
    expectError(() => service.create({ name: 'Fondo', type: 'fund', startDate: 8640000000000001, user: 'user' }), 'Datos de inversión no válidos')
  })

  it('edits investment details and validates ownership and fields', () => {
    const repository = createRepository()
    const service = new InvestmentsService(repository as any)
    service.edit('investment-1', 'user', { name: 'Nuevo nombre', type: 'other' })
    expect(repository.updateInvestment).toHaveBeenCalledWith('investment-1', 'user', { name: 'Nuevo nombre', type: 'other' })
    expectError(() => new InvestmentsService(createRepository({ find: jest.fn().mockReturnValue(null) }) as any).edit('missing', 'user', { name: 'Nombre' }), 'Inversión no encontrada')
    expectError(() => service.edit('investment-1', 'user', { name: ' ' }), 'Nombre no válido')
    expectError(() => service.edit('investment-1', 'user', { type: 'unknown' }), 'Tipo de inversión no válido')
    expectError(() => service.edit('investment-1', 'user', { startDate: Number.NaN }), 'Fecha no válida')
  })

  it('deletes an investment only when it belongs to the user', () => {
    const repository = createRepository({ operations: jest.fn().mockReturnValue([]) })
    const service = new InvestmentsService(repository as any)
    service.delete('investment-1', 'user')
    expect(repository.deleteInvestment).toHaveBeenCalledWith('investment-1', 'user')
    expectError(() => new InvestmentsService(createRepository() as any).delete('investment-1', 'user'), 'Elimina primero las operaciones vinculadas para borrar también sus movimientos bancarios')
    expectError(() => new InvestmentsService(createRepository({ find: jest.fn().mockReturnValue(null) }) as any).delete('missing', 'user'), 'Inversión no encontrada')
  })

  it('requires a movement for capital contributions and recoveries', () => {
    const service = new InvestmentsService(createRepository() as any)
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 100, date: 200, user: 'user' }), 'Selecciona un movimiento bancario para esta operación')
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'capital_recovery', amount: 100, date: 200, user: 'user' }), 'Selecciona un movimiento bancario para esta operación')
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'return_collected', amount: 100, date: 200, user: 'user' }), 'Selecciona un movimiento bancario para esta operación')
  })

  it('rejects operations for missing investments or invalid values', () => {
    const service = new InvestmentsService(createRepository() as any)
    expectError(() => new InvestmentsService(createRepository({ find: jest.fn().mockReturnValue(null) }) as any).addOperation({ investmentId: 'missing', type: 'return_generated', amount: 10, date: 1, user: 'user' }), 'Inversión no encontrada')
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'unknown', amount: 10, date: 1, user: 'user' }), 'Operación no válida')
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 0, date: 1, user: 'user' }), 'Operación no válida')
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 10, date: Number.NaN, user: 'user' }), 'Operación no válida')
  })

  it('rejects linking generated returns to movements', () => {
    const service = new InvestmentsService(createRepository() as any)
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 50, date: 200, transactionId: 'transaction-1', user: 'user' }), 'El rendimiento generado no se vincula a movimientos bancarios')
  })

  it('requires a linked operation to use the full bank movement amount', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue(transaction({ amount: 300, date: 1234 })) })
    const service = new InvestmentsService(repository as any)
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 200, date: 9999, transactionId: 'transaction-1', user: 'user' }), 'El importe de la operación debe coincidir con el movimiento bancario completo')
    service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 300, date: 9999, transactionId: 'transaction-1', user: 'user' })
    expect(repository.addOperation).toHaveBeenCalledWith(expect.objectContaining({ amount: 300, date: 1234, transactionId: 'transaction-1' }))
  })

  it('rejects collected returns linked to an unrelated non-computable category', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue(transaction({ type: 'not_computable', categoryId: 'other-category' })) })
    const service = new InvestmentsService(repository as any)
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'return_collected', amount: 100, date: 200, transactionId: 'transaction-1', user: 'user' }), 'El tipo o la categoría del movimiento no coincide con la operación')
  })

  it('accepts collected returns linked to income movements', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue(transaction({ type: 'income', categoryId: 'income-category' })) })
    const service = new InvestmentsService(repository as any)
    service.addOperation({ investmentId: 'investment-1', type: 'return_collected', amount: 100, date: 200, transactionId: 'transaction-1', user: 'user' })
    expect(repository.addOperation).toHaveBeenCalledWith(expect.objectContaining({ type: 'return_collected', amount: 100, date: 1234 }))
  })

  it('accepts collected returns linked to the configured non-computable category', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue(transaction({ type: 'not_computable', categoryId: 'category-1' })) })
    const service = new InvestmentsService(repository as any)
    service.addOperation({ investmentId: 'investment-1', type: 'return_collected', amount: 100, date: 200, transactionId: 'transaction-1', user: 'user' })
    expect(repository.addOperation).toHaveBeenCalledWith(expect.objectContaining({ type: 'return_collected', amount: 100, date: 1234 }))
  })

  it('rejects missing, yield-linked, split and movements linked to another investment', () => {
    const cases = [
      { findTransaction: jest.fn().mockReturnValue(null) },
      { findTransaction: jest.fn().mockReturnValue(transaction({ yieldId: 'yield-1' })) },
      { hasSplits: jest.fn().mockReturnValue(true) },
      { operationsByTransaction: jest.fn().mockReturnValue([operation({ investmentId: 'another-investment', transactionId: 'transaction-1' })]) }
    ]
    for (const overrides of cases) {
      const service = new InvestmentsService(createRepository(overrides) as any)
      expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 100, date: 200, transactionId: 'transaction-1', user: 'user' }), 'El movimiento no está disponible para vincular')
    }
  })

  it('rejects movements from another category and operations that do not use the full movement amount', () => {
    const wrongCategory = new InvestmentsService(createRepository({ findTransaction: jest.fn().mockReturnValue(transaction({ categoryId: 'other-category' })) }) as any)
    expectError(() => wrongCategory.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 100, date: 200, transactionId: 'transaction-1', user: 'user' }), 'El tipo o la categoría del movimiento no coincide con la operación')
    const wrongAmount = new InvestmentsService(createRepository() as any)
    expectError(() => wrongAmount.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 99, date: 200, transactionId: 'transaction-1', user: 'user' }), 'El importe de la operación debe coincidir con el movimiento bancario completo')
    const alreadyLinked = new InvestmentsService(createRepository({ operationsByTransaction: jest.fn().mockReturnValue([operation({ type: 'contribution', amount: 100, transactionId: 'transaction-1' })]) }) as any)
    expectError(() => alreadyLinked.addOperation({ investmentId: 'investment-1', type: 'contribution', amount: 100, date: 200, transactionId: 'transaction-1', user: 'user' }), 'El movimiento no está disponible para vincular')
  })

  it('does not allow recovering more capital than outstanding', () => {
    const repository = createRepository({ findTransaction: jest.fn().mockReturnValue(transaction({ amount: 751 })) })
    const service = new InvestmentsService(repository as any)
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'capital_recovery', amount: 751, date: 200, transactionId: 'transaction-1', user: 'user' }), 'La recuperación supera el capital pendiente')
  })

  it('allows generated returns without movements', () => {
    const service = new InvestmentsService(createRepository() as any)
    expect(service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 50, date: 200, user: 'user' })).toMatchObject({ type: 'return_generated', amount: 50 })
  })

  it('edits generated returns and validates operation data', () => {
    const repository = createRepository()
    const service = new InvestmentsService(repository as any)
    service.editOperation('investment-1', 'operation-1', 'user', { amount: 90, date: 300, notes: 'Corrección' })
    expect(repository.updateOperation).toHaveBeenCalledWith('operation-1', 'investment-1', 'user', expect.objectContaining({ amount: 90, date: 300, notes: 'Corrección' }))
    expectError(() => new InvestmentsService(createRepository({ findOperation: jest.fn().mockReturnValue(null) }) as any).editOperation('investment-1', 'missing', 'user', { notes: 'x' }), 'Operación no encontrada')
    expectError(() => service.editOperation('investment-1', 'operation-1', 'user', { amount: 0 }), 'Operación no válida')
    expectError(() => service.editOperation('investment-1', 'operation-1', 'user', { type: 'unknown' }), 'Operación no válida')
    expectError(() => service.editOperation('investment-1', 'operation-1', 'user', { date: Number.NaN }), 'Operación no válida')
  })

  it('keeps linked operation amount and date equal to the bank movement', () => {
    const repository = createRepository({
      findOperation: jest.fn().mockReturnValue(operation({ type: 'contribution', amount: 100, transactionId: 'transaction-1' })),
      findTransaction: jest.fn().mockReturnValue(transaction()),
      operations: jest.fn().mockReturnValue([{ id: 'op-other', type: 'contribution', amount: 1000 }, { id: 'op-recovery', type: 'capital_recovery', amount: 250 }])
    })
    const service = new InvestmentsService(repository as any)
    service.editOperation('investment-1', 'operation-1', 'user', { amount: 100, date: 9999, notes: 'Nota' })
    expect(repository.updateOperation).toHaveBeenCalledWith('operation-1', 'investment-1', 'user', expect.objectContaining({ amount: 100, date: 1234, notes: 'Nota' }))
  })

  it('requires linked operation edits to retain the full movement amount', () => {
    const linked = operation({ type: 'contribution', amount: 100, transactionId: 'transaction-1' })
    const wrongAmount = new InvestmentsService(createRepository({
      findOperation: jest.fn().mockReturnValue(linked),
      findTransaction: jest.fn().mockReturnValue(transaction({ amount: 100 }))
    }) as any)
    expectError(() => wrongAmount.editOperation('investment-1', 'operation-1', 'user', { amount: 99 }), 'El importe debe coincidir con el movimiento completo. Desvincula el movimiento antes de cambiar su tipo')
    expect((wrongAmount as any).repository.updateOperation).not.toHaveBeenCalled()
    const invalidMovement = new InvestmentsService(createRepository({
      findOperation: jest.fn().mockReturnValue(linked),
      findTransaction: jest.fn().mockReturnValue(transaction({ categoryId: 'wrong-category' }))
    }) as any)
    invalidMovement.editOperation('investment-1', 'operation-1', 'user', { notes: 'x' })
    expect((invalidMovement as any).repository.updateOperation).toHaveBeenCalledWith('operation-1', 'investment-1', 'user', expect.objectContaining({ notes: 'x' }))
  })

  it('does not allow unlinking capital operations or turning linked movements into generated returns', () => {
    const linked = operation({ type: 'contribution', amount: 100, transactionId: 'transaction-1' })
    const service = new InvestmentsService(createRepository({ findOperation: jest.fn().mockReturnValue(linked) }) as any)
    expectError(() => service.editOperation('investment-1', 'operation-1', 'user', { type: 'return_generated' }), 'El importe debe coincidir con el movimiento completo. Desvincula el movimiento antes de cambiar su tipo')
    const unlinked = new InvestmentsService(createRepository({ findOperation: jest.fn().mockReturnValue(operation({ type: 'contribution', transactionId: null })) }) as any)
    expectError(() => unlinked.editOperation('investment-1', 'operation-1', 'user', { notes: 'x' }), 'Esta operación necesita un movimiento bancario vinculado')
  })

  it('prevents editing a recovery above the remaining contributed capital', () => {
    const repository = createRepository({
      findOperation: jest.fn().mockReturnValue(operation({ type: 'capital_recovery', amount: 250, transactionId: 'transaction-1' })),
      findTransaction: jest.fn().mockReturnValue(transaction({ type: 'not_computable', categoryId: 'category-1', amount: 300 })),
      operations: jest.fn().mockReturnValue([{ id: 'op-contribution', type: 'contribution', amount: 50 }])
    })
    const service = new InvestmentsService(repository as any)
    expectError(() => service.editOperation('investment-1', 'operation-1', 'user', { amount: 100 }), 'La recuperación supera el capital pendiente')
  })

  it('deletes operations without deleting their bank movements and protects recovered capital', () => {
    const repository = createRepository()
    const service = new InvestmentsService(repository as any)
    service.deleteOperation('investment-1', 'operation-1', 'user')
    expect(repository.deleteOperation).toHaveBeenCalledWith('operation-1', 'investment-1', 'user')
    const contribution = new InvestmentsService(createRepository({
      findOperation: jest.fn().mockReturnValue(operation({ type: 'contribution', amount: 100 })),
      operations: jest.fn().mockReturnValue([{ id: 'operation-1', type: 'contribution', amount: 100 }, { id: 'recovery', type: 'capital_recovery', amount: 100 }])
    }) as any)
    expectError(() => contribution.deleteOperation('investment-1', 'operation-1', 'user'), 'No se puede eliminar: existen recuperaciones de este capital')
    expectError(() => new InvestmentsService(createRepository({ findOperation: jest.fn().mockReturnValue(null) }) as any).deleteOperation('investment-1', 'missing', 'user'), 'Operación no encontrada')
  })

  it('returns matching transactions only for valid operation types and configured settings', () => {
    const repository = createRepository()
    const service = new InvestmentsService(repository as any)
    expect(service.matchingTransactions('investment-1', 'contribution', 'user')).toHaveLength(1)
    expect(repository.matchingTransactions).toHaveBeenCalledWith('investment-1', 'contribution', 'user')
    expectError(() => new InvestmentsService(createRepository({ find: jest.fn().mockReturnValue(null) }) as any).matchingTransactions('missing', 'contribution', 'user'), 'Inversión no encontrada')
    expectError(() => service.matchingTransactions('investment-1', 'return_generated', 'user'), 'Tipo de operación no válido')
    const noSettings = createRepository({ getSettings: jest.fn().mockReturnValue(null) })
    expect(new InvestmentsService(noSettings as any).matchingTransactions('investment-1', 'contribution', 'user')).toEqual([])
    expect(noSettings.matchingTransactions).not.toHaveBeenCalled()
  })

  it('gets and updates the non-computable category setting', () => {
    const repository = createRepository()
    const service = new InvestmentsService(repository as any)
    expect(service.settings('user')).toMatchObject({ categoryId: 'category-1' })
    expectError(() => service.setSettings('', 'user'), 'Categoría no válida')
    const wrongCategory = new InvestmentsService(createRepository({ findCategory: jest.fn().mockReturnValue({ id: 'category-1', type: 'expense' }) }) as any)
    expectError(() => wrongCategory.setSettings('category-1', 'user'), 'Selecciona una categoría no computable')
    service.setSettings('category-1', 'user')
    expect(repository.setSettings).toHaveBeenCalledWith('category-1', 'user')
    service.clearSettings('user')
    expect(repository.deleteSettings).toHaveBeenCalledWith('user')
  })

  it('calculates outstanding capital in cents before converting to euros', () => {
    const repository = createRepository({
      operations: jest.fn().mockReturnValue([
        { id: 'contribution', type: 'contribution', amount: 0.3 },
        { id: 'recovery', type: 'capital_recovery', amount: 0.1 }
      ])
    })
    expect(new InvestmentsService(repository as any).detail('investment-1', 'user')?.outstanding).toBe(0.2)
  })

  it('rejects dates outside the JavaScript Date range', () => {
    const service = new InvestmentsService(createRepository() as any)
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 10, date: 8640000000000001, user: 'user' }), 'Operación no válida')
  })

  it('preserves the operation date when editing only notes on a linked movement', () => {
    const linked = operation({ type: 'contribution', amount: 100, date: 1234, transactionId: 'transaction-1' })
    const repository = createRepository({
      findOperation: jest.fn().mockReturnValue(linked),
      findTransaction: jest.fn().mockReturnValue(transaction({ date: 9999 }))
    })
    new InvestmentsService(repository as any).editOperation('investment-1', 'operation-1', 'user', { notes: 'Nota actualizada' })
    expect(repository.updateOperation).toHaveBeenCalledWith('operation-1', 'investment-1', 'user', expect.objectContaining({ date: 1234, notes: 'Nota actualizada' }))
  })

  it('only finalizes active investments with no outstanding capital', () => {
    const repository = createRepository({ find: jest.fn().mockReturnValue({ id: 'investment-1', status: 'active' }), operations: jest.fn().mockReturnValue([]) })
    const service = new InvestmentsService(repository as any)
    service.edit('investment-1', 'user', { status: 'completed' })
    expect(repository.updateInvestment).toHaveBeenCalledWith('investment-1', 'user', { status: 'completed' })
    const outstanding = new InvestmentsService(createRepository({
      find: jest.fn().mockReturnValue({ id: 'investment-1', status: 'active' }),
      operations: jest.fn().mockReturnValue([{ id: 'contribution', type: 'contribution', amount: 100 }])
    }) as any)
    expectError(() => outstanding.edit('investment-1', 'user', { status: 'completed' }), 'No se puede finalizar una inversión con capital pendiente')
    const completed = new InvestmentsService(createRepository({ find: jest.fn().mockReturnValue({ id: 'investment-1', status: 'completed' }) }) as any)
    expectError(() => completed.edit('investment-1', 'user', { status: 'completed' }), 'Transición de estado no válida')
  })

  it('prevents deleting operations from completed investments', () => {
    const repository = createRepository({ find: jest.fn().mockReturnValue({ id: 'investment-1', status: 'completed' }) })
    const service = new InvestmentsService(repository as any)
    expectError(() => service.deleteOperation('investment-1', 'operation-1', 'user'), 'No se pueden modificar operaciones de una inversión finalizada')
    expect(repository.deleteOperation).not.toHaveBeenCalled()
  })

  it('prevents new operations on completed investments', () => {
    const repository = createRepository({ find: jest.fn().mockReturnValue({ id: 'investment-1', status: 'completed' }) })
    const service = new InvestmentsService(repository as any)
    expectError(() => service.addOperation({ investmentId: 'investment-1', type: 'return_generated', amount: 10, date: 1, user: 'user' }), 'No se pueden registrar operaciones en una inversión finalizada')
  })
})
