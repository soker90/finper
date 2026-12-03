import { serializeCandidate } from './subscriptions.serializer'
import { SubscriptionsService } from './subscriptions.service'

type ISubscriptionsRepository = ReturnType<typeof import('./subscriptions.repository').createSubscriptionsRepository>

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000

interface TransactionForDetect {
  id: string
  date: number
  amount: number
  categoryId: string
  accountId: string
  user: string
}

const uniqueIds = (ids: string[]): string[] => [...new Set(ids)]

export class SubscriptionCandidateService {
  constructor (
    private repository: ISubscriptionsRepository,
    private subscriptionsService: SubscriptionsService
  ) {}

  public detectCandidates (transaction: TransactionForDetect): void {
    const from = transaction.date - ONE_WEEK_MS
    const to = transaction.date + ONE_WEEK_MS
    const splitCategoryIds = this.repository.findSplitCategoryIds(transaction.id)
    const categoryIds = uniqueIds([transaction.categoryId, ...splitCategoryIds])

    const matching = categoryIds.flatMap(categoryId =>
      this.repository.findMatchingSubscriptions({
        user: transaction.user, accountId: transaction.accountId, categoryId, from, to
      })
    )
    const uniqueMatching = [...new Map(matching.map(sub => [sub.id, sub])).values()]
    if (uniqueMatching.length === 0) return

    const orderedMatching = uniqueMatching.toSorted(
      (a, b) => Math.abs(a.amount - transaction.amount) - Math.abs(b.amount - transaction.amount)
    )

    this.repository.createCandidate({
      transactionId: transaction.id,
      subscriptionIds: orderedMatching.map(sub => sub.id),
      user: transaction.user
    })
  }

  public getCandidates (user: string) {
    const candidates = this.repository.findCandidatesByUser(user)
    if (candidates.length === 0) return []

    const transactionIds = uniqueIds(candidates.map(candidate => candidate.transactionId))
    const transactionsById = new Map(
      this.repository.findTransactionsByIds(transactionIds, user).map(transaction => [transaction.id, transaction] as const)
    )

    // Una transacción puede haberse eliminado después de crear la sugerencia.
    // No devolvemos candidatos huérfanos que la interfaz no puede mostrar ni asignar.
    const validCandidates = candidates.filter(candidate => transactionsById.has(candidate.transactionId))
    const orphanedCandidates = candidates.filter(candidate => !transactionsById.has(candidate.transactionId))
    orphanedCandidates.forEach(candidate => this.repository.deleteCandidate(candidate.id))
    if (validCandidates.length === 0) return []

    const subscriptionIds = uniqueIds(validCandidates.flatMap(candidate => candidate.subscriptionIds))
    const subscriptionsById = new Map(
      this.repository.findSubscriptionsByIds(subscriptionIds, user).map(subscription => [subscription.id, subscription] as const)
    )

    return validCandidates.map(candidate => {
      const transaction = transactionsById.get(candidate.transactionId)
      const orderedSubscriptions = candidate.subscriptionIds.flatMap(id => {
        const subscription = subscriptionsById.get(id)
        return subscription ? [subscription] : []
      })
      return serializeCandidate(candidate, transaction, orderedSubscriptions)
    })
  }

  public assignSubscription (candidateId: string, subscriptionId: string): void {
    const candidate = this.repository.findCandidateById(candidateId)
    this.repository.deleteCandidate(candidateId)
    /* v8 ignore next — validateCandidateExist runs before via controller */
    if (!candidate) return

    this.repository.linkTransactions(subscriptionId, [candidate.transactionId])
    try {
      this.subscriptionsService.recalculateNextPaymentDate(subscriptionId)
    } catch { /* fire-and-forget, no rompe la asignación */ }
  }

  public dismissCandidate (candidateId: string): void {
    this.repository.deleteCandidate(candidateId)
  }
}
