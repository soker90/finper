import {
  validateInvestmentCreateParams,
  validateInvestmentEditParams,
  validateInvestmentOperationParams,
  validateInvestmentOperationEditParams,
  validateInvestmentSettingsParams,
  validateInvestmentMatchingParams
} from '../investments.validators'

describe('Investment validators', () => {
  it('validates investment creation and edits', () => {
    expect(validateInvestmentCreateParams({ name: ' Fondo ', type: 'fund', startDate: 1 })).toMatchObject({ name: 'Fondo', type: 'fund' })
    expect(() => validateInvestmentCreateParams({ name: '', type: 'fund', startDate: 1 })).toThrow()
    expect(() => validateInvestmentCreateParams({ name: 'Fondo', type: 'invalid', startDate: 1 })).toThrow()
    expect(validateInvestmentEditParams({ notes: null })).toEqual({ notes: null })
    expect(validateInvestmentEditParams({ status: 'completed' })).toEqual({ status: 'completed' })
    expect(() => validateInvestmentEditParams({ status: 'active' })).toThrow()
    expect(() => validateInvestmentEditParams({})).toThrow()
    expect(() => validateInvestmentEditParams({ name: '' })).toThrow()
    expect(() => validateInvestmentEditParams({ type: 'invalid' })).toThrow()
  })

  it('requires movement links for capital and collected-return operations', () => {
    expect(validateInvestmentOperationParams({ type: 'contribution', amount: 10, date: 1, transactionId: 'tx' })).toMatchObject({ transactionId: 'tx' })
    expect(validateInvestmentOperationParams({ type: 'return_generated', amount: 10, date: 1 })).toMatchObject({ type: 'return_generated' })
    expect(() => validateInvestmentOperationParams({ type: 'contribution', amount: 10, date: 1 })).toThrow()
    expect(() => validateInvestmentOperationParams({ type: 'return_collected', amount: 10, date: 1 })).toThrow()
    expect(() => validateInvestmentOperationParams({ type: 'return_generated', amount: 10, date: 1, transactionId: 'tx' })).toThrow()
    expect(() => validateInvestmentOperationParams({ type: 'contribution', amount: 0, date: 1, transactionId: 'tx' })).toThrow()
    expect(() => validateInvestmentOperationParams({ type: 'unknown', amount: 10, date: 1, transactionId: 'tx' })).toThrow()
  })

  it('validates operation edits, settings and matching filters', () => {
    expect(validateInvestmentOperationEditParams({ notes: '' })).toEqual({ notes: '' })
    expect(() => validateInvestmentOperationEditParams({})).toThrow()
    expect(() => validateInvestmentOperationEditParams({ amount: 0 })).toThrow()
    expect(validateInvestmentSettingsParams({ categoryId: 'category-1' })).toEqual({ categoryId: 'category-1' })
    expect(() => validateInvestmentSettingsParams({ categoryId: '' })).toThrow()
    expect(validateInvestmentMatchingParams({ type: 'return_collected' })).toEqual({ type: 'return_collected' })
    expect(() => validateInvestmentMatchingParams({ type: 'return_generated' })).toThrow()
  })
})
