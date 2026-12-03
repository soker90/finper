import Boom from '@hapi/boom'
import { serializeInvestment, serializeInvestmentOperation, serializeMatchingTransaction } from './investments.serializer'

type Repository = ReturnType<typeof import('./investments.repository').createInvestmentsRepository>

export class InvestmentsService {
  constructor (private repository: Repository) {}

  public list (user: string) { return this.repository.list(user).map((investment) => this.detail(investment.id, user)) }

  public detail (id: string, user: string) {
    const investment = this.repository.find(id, user)
    if (!investment) return null
    const operations = this.repository.operations(id, user)
    const total = (type: string) => operations.filter((operation) => operation.type === type).reduce((sum, operation) => sum + operation.amount, 0)
    const contributed = total('contribution')
    const recovered = total('capital_recovery')
    return { ...serializeInvestment(investment), operations: operations.map(serializeInvestmentOperation), contributed, recovered, outstanding: contributed - recovered, returnGenerated: total('return_generated'), returnCollected: total('return_collected') }
  }

  public create (data: { name: string, type: string, startDate: number, notes?: string | null, user: string }) {
    if (typeof data.name !== 'string' || !data.name.trim() || typeof data.type !== 'string' || !data.type.trim() || !Number.isFinite(data.startDate)) throw Boom.badRequest('Datos de inversión no válidos').output
    return serializeInvestment(this.repository.create(data))
  }

  public addOperation (data: { investmentId: string, type: string, amount: number, date: number, notes?: string | null, transactionId?: string | null, user: string }) {
    if (!this.repository.find(data.investmentId, data.user)) throw Boom.notFound('Inversión no encontrada').output
    if (!['contribution', 'capital_recovery', 'return_generated', 'return_collected'].includes(data.type) || (data.transactionId !== undefined && typeof data.transactionId !== 'string') || !Number.isFinite(data.amount) || data.amount <= 0 || !Number.isFinite(data.date)) throw Boom.badRequest('Operación no válida').output
    if (data.type === 'return_generated' && data.transactionId) throw Boom.badRequest('El rendimiento generado no se vincula a movimientos bancarios').output
    let transactionDate = data.date
    if (data.transactionId) {
      const transaction = this.repository.findTransaction(data.transactionId, data.user)
      const settings = this.repository.getSettings(data.user)
      const linkedOperations = this.repository.operationsByTransaction(data.transactionId, data.user)
      const linkedAmount = linkedOperations.reduce((sum, operation) => sum + operation.amount, 0)
      if (!transaction || transaction.yieldId !== null || this.repository.hasSplits(data.transactionId, data.user) || linkedOperations.some((operation) => operation.investmentId !== data.investmentId) || linkedAmount + data.amount > transaction.amount) throw Boom.badData('El movimiento no es válido o la distribución supera su importe').output
      const validTransaction = data.type === 'return_collected'
        ? transaction.type === 'income' || (transaction.type === 'not_computable' && Boolean(settings) && transaction.categoryId === settings!.categoryId)
        : Boolean(settings) && transaction.categoryId === settings!.categoryId && transaction.type === 'not_computable'
      if (!validTransaction) throw Boom.badData('El tipo o la categoría del movimiento no coincide con la operación').output
      transactionDate = transaction.date
    }
    const detail = this.detail(data.investmentId, data.user)
    if (!detail) throw Boom.notFound('Inversión no encontrada').output
    if (data.type === 'capital_recovery' && data.amount > detail.outstanding) throw Boom.badData('La recuperación supera el capital pendiente').output
    return serializeInvestmentOperation(this.repository.addOperation({ ...data, date: transactionDate }))
  }

  public matchingTransactions (investmentId: string, type: string, user: string) {
    if (!this.repository.find(investmentId, user)) throw Boom.notFound('Inversión no encontrada').output
    if (!['contribution', 'capital_recovery', 'return_collected'].includes(type)) throw Boom.badRequest('Tipo de operación no válido').output
    return this.repository.matchingTransactions(investmentId, type, user).map(serializeMatchingTransaction)
  }

  public settings (user: string) { return this.repository.getSettings(user) }
  public setSettings (categoryId: string, user: string) {
    if (typeof categoryId !== 'string' || !categoryId) throw Boom.badRequest('Categoría no válida').output
    const category = this.repository.findCategory(categoryId, user)
    if (!category || category.type !== 'not_computable') throw Boom.badData('Selecciona una categoría no computable').output
    return this.repository.setSettings(categoryId, user)
  }
}
