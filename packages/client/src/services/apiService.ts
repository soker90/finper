import axios from 'axios'
import { ACCOUNTS, BUDGETS, CATEGORIES, DEBTS, LOANS, LOAN_DETAIL, LOAN_SIMULATE, PENSION_PLANS, PENSION_PLAN_DETAIL, PENSION_PLAN_MOVEMENTS, PENSION_PLAN_TRANSFER, TICKETS, TRANSACTIONS, SUBSCRIPTIONS, SUBSCRIPTION_CANDIDATES, SUPPLIES, SUPPLIES_PROPERTIES, SUPPLIES_READINGS, STOCKS, GOALS, YIELDS, YIELD_DETAIL, CREDIT_CARDS, INVESTMENTS } from 'constants/api-paths'

import type { TransactionType } from '@soker90/finper-types'
import type { Category, Transaction, Account, PensionTransaction, Debt, Loan, SubscriptionInput, SupplyReadingInput, StockPurchase, Goal, SimulationResult, YieldInput, InvestmentCreateInput, InvestmentEditInput, InvestmentOperation, InvestmentOperationCreateInput, InvestmentOperationEditInput, InvestmentRecord } from 'types'

const extractError = (error: any) => error.response?.data?.message || error.message
type ApiResult<T> = { data?: T, error?: string }

export const editAccount = (id: string, params: {
  name?: string,
  bank?: string,
  balance?: number,
  isActive?: boolean
}): Promise<{ data?: Account, error?: string | undefined }> => {
  return axios.patch(`${ACCOUNTS}/${id}`, params).then((data: any) => ({ data: data as Account })).catch((error: any) => ({ error: extractError(error) }))
}

export const addAccount = (params: { name?: string, bank?: string, balance?: number }): Promise<{
  data?: Account,
  error?: string | undefined
}> => {
  return axios.post(ACCOUNTS, params).then((data: any) => ({ data: data as Account })).catch((error: any) => ({ error: extractError(error) }))
}

export const transferAccountMoney = (params: { sourceId: string, destinationId: string, amount: number }): Promise<{
  error?: string | undefined
}> => {
  return axios.post(`${ACCOUNTS}/transfer`, params).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const editCategory = (id: string, params: { name: string, type: string, parent?: string, budgetRuleClass?: string }): Promise<{
  data?: Category,
  error?: string | undefined
}> => {
  return axios.patch(`${CATEGORIES}/${id}`, params).then((response: any) => ({ data: response.data as Category })).catch((error: any) => ({ error: extractError(error) }))
}

export const addCategory = (params: { name?: string, type: string, parent?: string, budgetRuleClass?: string, balance?: number }): Promise<{
  data?: Category,
  error?: string | undefined
}> => {
  return axios.post(CATEGORIES, params).then((response: any) => ({ data: response.data as Category })).catch((error: any) => ({ error: extractError(error) }))
}

export const copyBudgets = async (params: {
  month: number | string,
  year: number | string,
  monthOrigin: number,
  yearOrigin: number
}): Promise<{ error?: string } | any> => {
  return axios.post(BUDGETS, params).catch((error: any) => ({ error: extractError(error) }))
}

export const editBudget = async ({
  category,
  year,
  month,
  amount
}: {
  category: string,
  year: number | string,
  month: number | string,
  amount: number
}): Promise<any> => {
  return axios.patch(`${BUDGETS}/${category}/${year}/${month}`, { amount }).catch((error: any) => ({ error: extractError(error) }))
}

export const deleteCategory = (id: string): Promise<{ data?: Category, error?: string | undefined }> => {
  return axios.delete(`${CATEGORIES}/${id}`).then((data: any) => ({ data: data as Category })).catch((error: any) => ({ error: extractError(error) }))
}

type TransactionPayload = {
  date: number | null,
  amount: number,
  category?: string,
  account: string,
  note?: string,
  store?: string,
  type: TransactionType,
  tags?: string[],
  splits?: Array<{ category: string, amount: number, tags?: string[] }>
}

export const addTransaction = (params: TransactionPayload): Promise<{ data?: any, error?: string }> => {
  return axios.post(`${TRANSACTIONS}`, params).then((data: any) => ({ data: data as Transaction })).catch((error: any) => ({ error: extractError(error) }))
}

export const editTransaction = (id: string, params: TransactionPayload): Promise<{ data?: any, error?: string }> => {
  return axios.put(`${TRANSACTIONS}/${id}`, params).then((data: any) => ({ data: data as Transaction })).catch((error: any) => ({ error: extractError(error) }))
}

export const deleteTransaction = (id: string): Promise<{ data?: any, error?: string }> => {
  return axios.delete(`${TRANSACTIONS}/${id}`).then((data: any) => ({ data: data as Transaction })).catch((error: any) => ({ error: extractError(error) }))
}

export const editDebt = (id: string, params: Debt): Promise<{
  data?: Debt,
  error?: string | undefined
}> => {
  return axios.put(`${DEBTS}/${id}`, params).then((data: any) => ({ data: data as Debt })).catch((error: any) => ({ error: extractError(error) }))
}

export const addDebt = (params: Debt): Promise<{
  data?: Debt,
  error?: string | undefined
}> => {
  return axios.post(DEBTS, params).then((data: any) => ({ data: data as Debt })).catch((error: any) => ({ error: extractError(error) }))
}

export const deleteDebt = (id: string): Promise<{ data?: any, error?: string }> => {
  return axios.delete(`${DEBTS}/${id}`).then((data: any) => ({ data: data as Debt })).catch((error: any) => ({ error: extractError(error) }))
}

export const payDebt = (id: string, amount: number): Promise<{ data?: Debt | null, error?: string }> => {
  return axios.post(`${DEBTS}/${id}/pay`, { amount }).then((data: any) => ({ data: data as Debt })).catch((error: any) => ({ error: extractError(error) }))
}

export const reviewTicket = (id: string): Promise<{ error?: string }> => {
  return axios.patch(`${TICKETS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const deleteTicket = (id: string): Promise<{ error?: string }> => {
  return axios.delete(`${TICKETS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const addLoan = (params: Partial<Loan>): Promise<{ data?: Loan, error?: string }> => {
  return axios.post(LOANS, params).then((data: any) => ({ data: data as Loan })).catch((error: any) => ({ error: extractError(error) }))
}

export const editLoan = (id: string, params: Partial<Loan>): Promise<{ data?: Loan, error?: string }> => {
  return axios.put(`${LOANS}/${id}`, params).then((data: any) => ({ data: data as Loan })).catch((error: any) => ({ error: extractError(error) }))
}

export const deleteLoan = (id: string): Promise<{ error?: string }> => {
  return axios.delete(`${LOANS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const payLoanOrdinary = (id: string, params?: { date?: number, amount?: number, addMovement?: boolean }): Promise<{ error?: string }> => {
  return axios.post(`${LOAN_DETAIL(id)}/pay`, params ?? {}).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const payLoanExtraordinary = (id: string, params: { amount: number, mode: 'reduceQuota' | 'reduceTerm', date?: number, addMovement?: boolean }): Promise<{ error?: string }> => {
  return axios.post(`${LOAN_DETAIL(id)}/amortize`, params).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const addLoanEvent = (id: string, params: { date: number, newRate: number, newPayment: number }): Promise<{ error?: string }> => {
  return axios.post(`${LOAN_DETAIL(id)}/events`, params).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const deleteLoanPayment = (loanId: string, paymentId: string): Promise<{ error?: string }> => {
  return axios.delete(`${LOAN_DETAIL(loanId)}/payments/${paymentId}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const editLoanPayment = (loanId: string, paymentId: string, params: {
  date?: number,
  amount?: number,
  interest?: number,
  principal?: number,
  type?: 'ordinary' | 'extraordinary'
}): Promise<{ error?: string }> => {
  return axios.put(`${LOAN_DETAIL(loanId)}/payments/${paymentId}`, params).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
}

export const simulateLoanPayoff = (id: string, lumpSum: number): Promise<{ data?: SimulationResult, error?: string }> => {
  return axios.post(LOAN_SIMULATE(id), { lumpSum }).then((response: any) => ({ data: response.data as SimulationResult })).catch((error: any) => ({ error: extractError(error) }))
}

// Subscriptions
export const addSubscription = (params: SubscriptionInput): Promise<{ data?: any, error?: string }> =>
  axios.post(SUBSCRIPTIONS, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error) }))

export const editSubscription = (id: string, params: Partial<SubscriptionInput>): Promise<{ data?: any, error?: string }> =>
  axios.put(`${SUBSCRIPTIONS}/${id}`, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error) }))

export const deleteSubscription = (id: string): Promise<{ error?: string }> =>
  axios.delete(`${SUBSCRIPTIONS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const linkSubscriptionTransactions = (id: string, transactionIds: string[]): Promise<{ error?: string }> =>
  axios.post(`${SUBSCRIPTIONS}/${id}/link-transactions`, { transactionIds }).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const unlinkSubscriptionTransaction = (id: string, transactionId: string): Promise<{ error?: string }> =>
  axios.delete(`${SUBSCRIPTIONS}/${id}/unlink-transactions/${transactionId}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

// Candidates
export const assignSubscriptionCandidate = (candidateId: string, subscriptionId: string): Promise<{ error?: string }> =>
  axios.post(`${SUBSCRIPTION_CANDIDATES}/${candidateId}/assign`, { subscriptionId }).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const dismissSubscriptionCandidate = (candidateId: string): Promise<{ error?: string }> =>
  axios.post(`${SUBSCRIPTION_CANDIDATES}/${candidateId}/dismiss`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

// Properties
export const addProperty = (params: { name: string }): Promise<{ data?: any, error?: string }> =>
  axios.post(SUPPLIES_PROPERTIES, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error) }))

export const editProperty = (id: string, params: { name: string }): Promise<{ data?: any, error?: string }> =>
  axios.put(`${SUPPLIES_PROPERTIES}/${id}`, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error) }))

export const deleteProperty = (id: string): Promise<{ error?: string }> =>
  axios.delete(`${SUPPLIES_PROPERTIES}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

// Supplies
export const addSupply = (params: { name?: string, type: string, propertyId: string }): Promise<{ data?: any, error?: string }> =>
  axios.post(`${SUPPLIES}`, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error) }))

export const editSupply = (id: string, params: { name?: string, type: string, propertyId: string }): Promise<{ data?: any, error?: string }> =>
  axios.put(`${SUPPLIES}/${id}`, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error) }))

export const deleteSupply = (id: string): Promise<{ error?: string }> =>
  axios.delete(`${SUPPLIES}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

// Supply Readings
export const addSupplyReading = (params: SupplyReadingInput): Promise<{ data?: any, error?: string }> =>
  axios.post(SUPPLIES_READINGS, params)
    .then((data: any) => ({ data }))
    .catch((error: any) => ({ error: extractError(error) }))

export const editSupplyReading = (id: string, params: SupplyReadingInput): Promise<{ data?: any, error?: string }> =>
  axios.put(`${SUPPLIES_READINGS}/${id}`, params)
    .then((data: any) => ({ data }))
    .catch((error: any) => ({ error: extractError(error) }))

export const deleteSupplyReading = (id: string): Promise<{ error?: string }> =>
  axios.delete(`${SUPPLIES_READINGS}/${id}`)
    .then(() => ({}))
    .catch((error: any) => ({ error: extractError(error) }))

// Stocks
export const addStockApi = (params: Omit<StockPurchase, '_id'>): Promise<{ data?: StockPurchase, error?: string }> =>
  axios.post(STOCKS, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error) }))

export const deleteStockApi = (id: string): Promise<{ error?: string }> =>
  axios.delete(`${STOCKS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const addGoal = (params: { name: string, targetAmount: number, deadline?: string | null, color: string, icon: string }): Promise<{ data?: Goal, error?: string }> =>
  axios.post(GOALS, params).then((data: any) => ({ data: data as Goal })).catch((error: any) => ({ error: extractError(error) }))

export const editGoal = (id: string, params: { name?: string, targetAmount?: number, deadline?: string | null, color?: string, icon?: string }): Promise<{ data?: Goal, error?: string }> =>
  axios.put(`${GOALS}/${id}`, params).then((data: any) => ({ data: data as Goal })).catch((error: any) => ({ error: extractError(error) }))

export const deleteGoal = (id: string): Promise<{ error?: string }> =>
  axios.delete(`${GOALS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const fundGoal = (id: string, amount: number): Promise<{ data?: Goal, error?: string }> =>
  axios.post(`${GOALS}/${id}/fund`, { amount }).then((data: any) => ({ data: data as Goal })).catch((error: any) => ({ error: extractError(error) }))

export const withdrawGoal = (id: string, amount: number): Promise<{ data?: Goal, error?: string }> =>
  axios.post(`${GOALS}/${id}/withdraw`, { amount }).then((data: any) => ({ data: data as Goal })).catch((error: any) => ({ error: extractError(error) }))

// Yields (Rendimientos)
// When creation/edit conflicts with an existing yield (same account+type), the
// API attaches the conflicting yield's id so the UI can link straight to it.
const extractExistingYieldId = (error: any): string | undefined => error.response?.data?.existingYieldId

export const addYield = (params: YieldInput): Promise<{ data?: any, error?: string, existingYieldId?: string }> =>
  axios.post(YIELDS, params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error), existingYieldId: extractExistingYieldId(error) }))

export const editYield = (id: string, params: Partial<YieldInput>): Promise<{ data?: any, error?: string, existingYieldId?: string }> =>
  axios.put(YIELD_DETAIL(id), params).then((data: any) => ({ data })).catch((error: any) => ({ error: extractError(error), existingYieldId: extractExistingYieldId(error) }))

export const deleteYield = (id: string): Promise<{ error?: string }> =>
  axios.delete(YIELD_DETAIL(id)).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const linkYieldTransactions = (id: string, payload: { transactionIds: string[], settlementId?: string | null, tae?: number | null, averageBalance?: number | null }): Promise<{ error?: string }> =>
  axios.post(`${YIELD_DETAIL(id)}/link-transactions`, payload).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const editYieldSettlement = ({ id, settlementId, payload }: { id: string, settlementId: string, payload: { tae?: number | null, averageBalance?: number | null } }): Promise<{ error?: string }> =>
  axios.put(`${YIELD_DETAIL(id)}/settlements/${settlementId}`, payload).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const unlinkYieldTransaction = (id: string, transactionId: string): Promise<{ error?: string }> =>
  axios.delete(`${YIELD_DETAIL(id)}/unlink-transactions/${transactionId}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const deleteYieldSettlement = (id: string, settlementId: string): Promise<{ error?: string }> =>
  axios.delete(`${YIELD_DETAIL(id)}/settlements/${settlementId}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

// Credit Cards
export const addCreditCard = (params: { name: string, accountId: string, limit?: number | null, logoBank?: string | null }): Promise<{ data?: any, error?: string }> =>
  axios.post(CREDIT_CARDS, params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const editCreditCard = (id: string, params: { name?: string, accountId?: string, limit?: number | null, logoBank?: string | null }): Promise<{ data?: any, error?: string }> =>
  axios.patch(`${CREDIT_CARDS}/${id}`, params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const deleteCreditCard = (id: string): Promise<{ error?: string }> =>
  axios.delete(`${CREDIT_CARDS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

type CreditCardMovementPayload = {
  date?: number
  amount?: number
  type?: 'expense' | 'income'
  categoryId?: string
  storeId?: string | null
  note?: string | null
  tags?: string[]
  splits?: Array<{ categoryId: string, amount: number, tags?: string[] }>
}

export const addCreditCardMovement = (creditCardId: string, params: CreditCardMovementPayload & { date: number, amount: number, categoryId: string }): Promise<{ data?: any, error?: string }> =>
  axios.post(`${CREDIT_CARDS}/${creditCardId}/movements`, params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const editCreditCardMovement = ({ creditCardId, movementId, params }: {
  creditCardId: string
  movementId: string
  params: CreditCardMovementPayload
}): Promise<{ data?: any, error?: string }> =>
  axios.patch(`${CREDIT_CARDS}/${creditCardId}/movements/${movementId}`, params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const deleteCreditCardMovement = (creditCardId: string, movementId: string): Promise<{ error?: string }> =>
  axios.delete(`${CREDIT_CARDS}/${creditCardId}/movements/${movementId}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const payCreditCardDebt = (creditCardId: string, payload: {
  movementIds?: string[]
  amount?: number
  all?: boolean
}): Promise<{ data?: any, error?: string }> =>
  axios.post(`${CREDIT_CARDS}/${creditCardId}/pay-debt`, payload).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

// Pension Plans
export const addPensionPlan = (params: { name: string, color: string }): Promise<{ data?: any, error?: string }> =>
  axios.post(PENSION_PLANS, params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const editPensionPlan = (id: string, params: { name?: string, color?: string }): Promise<{ data?: any, error?: string }> =>
  axios.patch(PENSION_PLAN_DETAIL(id), params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const deletePensionPlan = (id: string): Promise<{ error?: string }> =>
  axios.delete(PENSION_PLAN_DETAIL(id)).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const addPensionMovement = (planId: string, params: PensionTransaction): Promise<{ data?: any, error?: string }> =>
  axios.post(PENSION_PLAN_MOVEMENTS(planId), params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const editPensionMovement = ({ planId, movementId, params }: { planId: string, movementId: string, params: Partial<PensionTransaction> }): Promise<{ data?: any, error?: string }> =>
  axios.patch(`${PENSION_PLAN_MOVEMENTS(planId)}/${movementId}`, params).then((res: any) => ({ data: res.data })).catch((error: any) => ({ error: extractError(error) }))

export const deletePensionMovement = (planId: string, movementId: string): Promise<{ error?: string }> =>
  axios.delete(`${PENSION_PLAN_MOVEMENTS(planId)}/${movementId}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const transferPensionAssets = ({
  planId,
  destinationPlanId,
  destinationUnits,
  destinationValue,
  date
}: {
  planId: string
  destinationPlanId: string
  destinationUnits: number
  destinationValue: number
  date?: number
}): Promise<{ error?: string }> =>
  axios.post(PENSION_PLAN_TRANSFER(planId), {
    destinationPlanId,
    destinationUnits,
    destinationValue,
    ...(date !== undefined ? { date } : {})
  }).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

// Investments
export const addInvestment = (params: InvestmentCreateInput): Promise<ApiResult<InvestmentRecord>> =>
  axios.post<InvestmentRecord>(INVESTMENTS, params)
    .then(({ data }) => ({ data }))
    .catch((error: any) => ({ error: extractError(error) }))

export const addInvestmentOperation = (id: string, params: InvestmentOperationCreateInput): Promise<ApiResult<InvestmentOperation>> =>
  axios.post<InvestmentOperation>(`${INVESTMENTS}/${id}/operations`, params)
    .then(({ data }) => ({ data }))
    .catch((error: any) => ({ error: extractError(error) }))

export const saveInvestmentSettings = (categoryId: string): Promise<{ error?: string }> => axios.put(`${INVESTMENTS}/settings`, { categoryId }).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
export const clearInvestmentSettings = (): Promise<{ error?: string }> => axios.delete(`${INVESTMENTS}/settings`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const editInvestmentApi = (id: string, params: InvestmentEditInput): Promise<ApiResult<InvestmentRecord>> =>
  axios.patch<InvestmentRecord>(`${INVESTMENTS}/${id}`, params)
    .then(({ data }) => ({ data }))
    .catch((error: any) => ({ error: extractError(error) }))

export const deleteInvestmentApi = (id: string): Promise<{ error?: string }> => axios.delete(`${INVESTMENTS}/${id}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))

export const editInvestmentOperation = (id: string, operationId: string, params: InvestmentOperationEditInput): Promise<ApiResult<InvestmentOperation>> =>
  axios.patch<InvestmentOperation>(`${INVESTMENTS}/${id}/operations/${operationId}`, params)
    .then(({ data }) => ({ data }))
    .catch((error: any) => ({ error: extractError(error) }))

export const deleteInvestmentOperation = (id: string, operationId: string): Promise<{ error?: string }> => axios.delete(`${INVESTMENTS}/${id}/operations/${operationId}`).then(() => ({})).catch((error: any) => ({ error: extractError(error) }))
