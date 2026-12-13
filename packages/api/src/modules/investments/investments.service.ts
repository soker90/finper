import Boom from '@hapi/boom'
import { serializeInvestment, serializeInvestmentOperation, serializeMatchingTransaction } from './investments.serializer'

type Repository = ReturnType<typeof import('./investments.repository').createInvestmentsRepository>
type Investment = NonNullable<ReturnType<Repository['find']>>
type InvestmentOperation = ReturnType<Repository['operations']>[number]
const operationTypes = ['contribution', 'capital_recovery', 'return_generated', 'return_collected']
const investmentTypes = ['private_loan', 'deposit', 'treasury_bill', 'fund', 'other']
const toCents = (amount: number) => Math.round(amount * 100)
const fromCents = (cents: number) => cents / 100
const isValidDate = (date: number) => Number.isFinite(date) && Math.abs(date) <= 8.64e15

const serializeInvestmentDetail = (investment: Investment, operations: InvestmentOperation[]) => {
  const totals = operations.reduce((summary, operation) => {
    const amountCents = toCents(operation.amount)

    switch (operation.type) {
      case 'contribution':
        summary.contributed += amountCents
        break
      case 'capital_recovery':
        summary.recovered += amountCents
        break
      case 'return_generated':
        summary.returnGenerated += amountCents
        break
      case 'return_collected':
        summary.returnCollected += amountCents
        break
    }

    return summary
  }, { contributed: 0, recovered: 0, returnGenerated: 0, returnCollected: 0 })

  return {
    ...serializeInvestment(investment),
    operations: operations.map(serializeInvestmentOperation),
    contributed: fromCents(totals.contributed),
    recovered: fromCents(totals.recovered),
    outstanding: fromCents(totals.contributed - totals.recovered),
    returnGenerated: fromCents(totals.returnGenerated),
    returnCollected: fromCents(totals.returnCollected)
  }
}

export class InvestmentsService {
  constructor (private repository: Repository) {}

  public list (user: string) {
    const investments = this.repository.list(user)
    if (investments.length === 0) return []

    const operationsByInvestment = new Map<string, InvestmentOperation[]>()
    for (const operation of this.repository.operationsForUser(user)) {
      const investmentOperations = operationsByInvestment.get(operation.investmentId) ?? []
      investmentOperations.push(operation)
      operationsByInvestment.set(operation.investmentId, investmentOperations)
    }

    return investments.map((investment) =>
      serializeInvestmentDetail(investment, operationsByInvestment.get(investment.id) ?? [])
    )
  }

  public detail (id: string, user: string) {
    const investment = this.repository.find(id, user)
    if (!investment) return null
    return serializeInvestmentDetail(investment, this.repository.operations(id, user))
  }

  public create (data: { name: string, type: string, startDate: number, notes?: string | null, user: string }) {
    if (typeof data.name !== 'string' || !data.name.trim() || !investmentTypes.includes(data.type) || !isValidDate(data.startDate)) throw Boom.badRequest('Datos de inversión no válidos').output
    return serializeInvestment(this.repository.create(data))
  }

  public edit (id: string, user: string, data: { name?: string, type?: string, startDate?: number, notes?: string | null, status?: 'completed' }) {
    const current = this.repository.find(id, user)
    if (!current) throw Boom.notFound('Inversión no encontrada').output
    if (data.name !== undefined && !data.name.trim()) throw Boom.badRequest('Nombre no válido').output
    if (data.type !== undefined && !investmentTypes.includes(data.type)) throw Boom.badRequest('Tipo de inversión no válido').output
    if (data.startDate !== undefined && !isValidDate(data.startDate)) throw Boom.badRequest('Fecha no válida').output
    if (data.status !== undefined) {
      if (data.status !== 'completed' || current.status !== 'active') throw Boom.badRequest('Transición de estado no válida').output
      const detail = this.detail(id, user)
      if (detail && toCents(detail.outstanding) !== 0) throw Boom.badData('No se puede finalizar una inversión con capital pendiente').output
    }
    return serializeInvestment(this.repository.updateInvestment(id, user, data)!)
  }

  public delete (id: string, user: string) {
    if (!this.repository.find(id, user)) throw Boom.notFound('Inversión no encontrada').output
    this.repository.deleteInvestment(id, user)
  }

  private isValidMovement (type: string, transaction: ReturnType<Repository['findTransaction']>, categoryId?: string) {
    if (type === 'return_generated') return false
    if (type === 'return_collected') {
      return transaction?.type === 'income' ||
        (transaction?.type === 'not_computable' && Boolean(categoryId) && transaction.categoryId === categoryId)
    }
    return transaction?.type === 'not_computable' && Boolean(categoryId) && transaction.categoryId === categoryId
  }

  public addOperation (data: { investmentId: string, type: string, amount: number, date: number, notes?: string | null, transactionId?: string | null, user: string }) {
    const investment = this.repository.find(data.investmentId, data.user)
    if (!investment) throw Boom.notFound('Inversión no encontrada').output
    if (investment.status !== 'active') throw Boom.badData('No se pueden registrar operaciones en una inversión finalizada').output
    const amount = fromCents(toCents(data.amount))
    if (!operationTypes.includes(data.type) || !Number.isFinite(amount) || amount <= 0 || !isValidDate(data.date)) throw Boom.badRequest('Operación no válida').output
    if (data.type === 'return_generated') {
      if (data.transactionId) throw Boom.badRequest('El rendimiento generado no se vincula a movimientos bancarios').output
    } else if (typeof data.transactionId !== 'string' || !data.transactionId) {
      throw Boom.badRequest('Selecciona un movimiento bancario para esta operación').output
    }

    let transactionDate = data.date
    if (data.transactionId) {
      const transaction = this.repository.findTransaction(data.transactionId, data.user)
      const settings = this.repository.getSettings(data.user)
      const linkedOperations = this.repository.operationsByTransaction(data.transactionId, data.user)
      const belongsToAnotherInvestment = linkedOperations.some((operation) => operation.investmentId !== data.investmentId)
      const alreadyAllocated = linkedOperations.reduce((sum, operation) => sum + toCents(operation.amount), 0)
      if (!transaction || transaction.yieldId !== null || this.repository.hasSplits(data.transactionId, data.user) || belongsToAnotherInvestment) throw Boom.badData('El movimiento no está disponible para vincular').output
      if (!this.isValidMovement(data.type, transaction, settings?.categoryId)) throw Boom.badData('El tipo o la categoría del movimiento no coincide con la operación').output
      if (toCents(amount) + alreadyAllocated > toCents(transaction.amount)) throw Boom.badData('El importe supera el saldo disponible del movimiento bancario').output
      transactionDate = transaction.date
    }

    const detail = this.detail(data.investmentId, data.user)
    if (!detail) throw Boom.notFound('Inversión no encontrada').output
    if (data.type === 'capital_recovery' && toCents(amount) > toCents(detail.outstanding)) throw Boom.badData('La recuperación supera el capital pendiente').output
    return serializeInvestmentOperation(this.repository.addOperation({ ...data, amount, date: transactionDate }))
  }

  public editOperation (investmentId: string, operationId: string, user: string, data: { type?: string, amount?: number, date?: number, notes?: string | null }) {
    const investment = this.repository.find(investmentId, user)
    if (!investment) throw Boom.notFound('Inversión no encontrada').output
    if (investment.status !== 'active') throw Boom.badData('No se pueden modificar operaciones de una inversión finalizada').output
    const current = this.repository.findOperation(operationId, investmentId, user)
    if (!current) throw Boom.notFound('Operación no encontrada').output
    const type = data.type ?? current.type
    const amount = fromCents(toCents(data.amount ?? current.amount))
    if (!operationTypes.includes(type) || !Number.isFinite(amount) || amount <= 0 || (data.date !== undefined && !isValidDate(data.date))) throw Boom.badRequest('Operación no válida').output

    let date = data.date ?? current.date
    const notesOnly = data.date === undefined && data.type === undefined && data.amount === undefined
    if (current.transactionId) {
      const transaction = this.repository.findTransaction(current.transactionId, user)
      const settings = this.repository.getSettings(user)
      const movementChanged = type !== current.type || toCents(amount) !== toCents(current.amount)
      const validMovement = !movementChanged || this.isValidMovement(type, transaction, settings?.categoryId)
      const otherAllocations = this.repository.operationsByTransaction(current.transactionId, user)
        .filter((operation) => operation.id !== operationId)
        .reduce((sum, operation) => sum + toCents(operation.amount), 0)
      if (!transaction || transaction.yieldId !== null || this.repository.hasSplits(current.transactionId, user) ||
        (movementChanged && (!validMovement || toCents(amount) + otherAllocations > toCents(transaction.amount)))) {
        throw Boom.badData('Desvincula el movimiento antes de modificar el importe o el tipo de la operación').output
      }
      if (!notesOnly) date = transaction.date
    } else if (type !== 'return_generated') {
      throw Boom.badData('Esta operación necesita un movimiento bancario vinculado').output
    }

    const operations = this.repository.operations(investmentId, user).filter((operation) => operation.id !== operationId)
    const contributed = operations.filter((operation) => operation.type === 'contribution').reduce((sum, operation) => sum + toCents(operation.amount), 0) + (type === 'contribution' ? toCents(amount) : 0)
    const recovered = operations.filter((operation) => operation.type === 'capital_recovery').reduce((sum, operation) => sum + toCents(operation.amount), 0) + (type === 'capital_recovery' ? toCents(amount) : 0)
    if (recovered > contributed) throw Boom.badData('La recuperación supera el capital pendiente').output
    return serializeInvestmentOperation(this.repository.updateOperation(operationId, investmentId, user, { type, amount, date, notes: data.notes })!)
  }

  public deleteOperation (investmentId: string, operationId: string, user: string) {
    const investment = this.repository.find(investmentId, user)
    if (!investment) throw Boom.notFound('Inversión no encontrada').output
    if (investment.status !== 'active') throw Boom.badData('No se pueden modificar operaciones de una inversión finalizada').output
    const current = this.repository.findOperation(operationId, investmentId, user)
    if (!current) throw Boom.notFound('Operación no encontrada').output
    if (current.type === 'contribution') {
      const operations = this.repository.operations(investmentId, user).filter((operation) => operation.id !== operationId)
      const contributed = operations.filter((operation) => operation.type === 'contribution').reduce((sum, operation) => sum + toCents(operation.amount), 0)
      const recovered = operations.filter((operation) => operation.type === 'capital_recovery').reduce((sum, operation) => sum + toCents(operation.amount), 0)
      if (recovered > contributed) throw Boom.badData('No se puede eliminar: existen recuperaciones de este capital').output
    }
    this.repository.deleteOperation(operationId, investmentId, user)
  }

  public matchingTransactions (investmentId: string, type: string, user: string) {
    if (!this.repository.find(investmentId, user)) throw Boom.notFound('Inversión no encontrada').output
    if (!['contribution', 'capital_recovery', 'return_collected'].includes(type)) throw Boom.badRequest('Tipo de operación no válido').output
    if (type !== 'return_collected' && !this.repository.getSettings(user)) return []
    return this.repository.matchingTransactions(investmentId, type, user).map(serializeMatchingTransaction)
  }

  public settings (user: string) { return this.repository.getSettings(user) }
  public clearSettings (user: string) { this.repository.deleteSettings(user) }
  public setSettings (categoryId: string, user: string) {
    if (typeof categoryId !== 'string' || !categoryId) throw Boom.badRequest('Categoría no válida').output
    const category = this.repository.findCategory(categoryId, user)
    if (!category || category.type !== 'not_computable') throw Boom.badData('Selecciona una categoría no computable').output
    return this.repository.setSettings(categoryId, user)
  }
}
