import type { RefObject } from 'react'
import type {
  Investment,
  InvestmentOperationTarget,
  InvestmentOperationType,
  InvestmentType,
  MatchingTransaction
} from 'types'

export type InvestmentDialogsProps = {
  labels: Record<InvestmentOperationType, string>
  saving: boolean
  error: string
  createOpen: boolean
  setCreateOpen: (value: boolean) => void
  name: string
  setName: (value: string) => void
  type: InvestmentType
  setType: (value: InvestmentType) => void
  create: () => void
  target: Investment | null
  setTarget: (value: Investment | null) => void
  op: InvestmentOperationType
  setOp: (value: InvestmentOperationType) => void
  amount: string
  setAmount: (value: string) => void
  transactionId: string
  setTransactionId: (value: string) => void
  matchingKey: string | null
  matchingTransactions: MatchingTransaction[]
  matchingError: unknown
  matchingLoading: boolean
  retryMatching: () => void
  amountError: string
  setAmountError: (value: string) => void
  movementError: string
  setMovementError: (value: string) => void
  amountInputRef: RefObject<HTMLInputElement | null>
  movementInputRef: RefObject<HTMLInputElement | null>
  addOp: () => void
  editingInvestment: Investment | null
  setEditingInvestment: (value: Investment | null) => void
  editName: string
  setEditName: (value: string) => void
  editType: InvestmentType
  setEditType: (value: InvestmentType) => void
  saveInvestment: () => void
  editingOperation: InvestmentOperationTarget | null
  setEditingOperation: (value: InvestmentOperationTarget | null) => void
  editAmount: string
  setEditAmount: (value: string) => void
  editDate: string
  setEditDate: (value: string) => void
  editNotes: string
  setEditNotes: (value: string) => void
  saveOperation: () => void
  deletingInvestment: Investment | null
  setDeletingInvestment: (value: Investment | null) => void
  deletingOperation: InvestmentOperationTarget | null
  setDeletingOperation: (value: InvestmentOperationTarget | null) => void
  removeInvestment: () => void
  removeOperation: () => void
  completingInvestment: Investment | null
  setCompletingInvestment: (value: Investment | null) => void
  completeInvestment: () => void
}
