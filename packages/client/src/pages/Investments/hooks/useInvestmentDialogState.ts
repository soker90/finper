import { useRef, useState } from 'react'
import useSWR from 'swr'
import { INVESTMENTS } from 'constants/api-paths'
import type {
  Investment,
  InvestmentOperation,
  InvestmentOperationTarget,
  InvestmentOperationType,
  InvestmentSettings,
  InvestmentType,
  MatchingTransaction
} from 'types'
import { toDateInputValue } from '../utils'

const useInvestmentDialogState = () => {
  const [createOpen, setCreateOpen] = useState(false)
  const [target, setTarget] = useState<Investment | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState<InvestmentType>('other')
  const [operationType, setOperationType] = useState<InvestmentOperationType>('contribution')
  const [amount, setAmount] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const { data: investmentSettings, isLoading: settingsLoading } = useSWR<InvestmentSettings | null>(`${INVESTMENTS}/settings`)
  const matchingKey = target && operationType !== 'return_generated'
    ? `${INVESTMENTS}/${target._id}/matching-transactions?type=${operationType}`
    : null
  const {
    data: matchingTransactions = [],
    error: matchingError,
    isLoading: matchingLoading,
    mutate: retryMatching
  } = useSWR<MatchingTransaction[]>(matchingKey)

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null)
  const [editingOperation, setEditingOperation] = useState<InvestmentOperationTarget | null>(null)
  const [deletingInvestment, setDeletingInvestment] = useState<Investment | null>(null)
  const [deletingOperation, setDeletingOperation] = useState<InvestmentOperationTarget | null>(null)
  const [completingInvestment, setCompletingInvestment] = useState<Investment | null>(null)
  const [editName, setEditName] = useState('')
  const [editType, setEditType] = useState<InvestmentType>('other')
  const [editAmount, setEditAmount] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [amountError, setAmountError] = useState('')
  const [movementError, setMovementError] = useState('')
  const amountInputRef = useRef<HTMLInputElement>(null)
  const movementInputRef = useRef<HTMLInputElement>(null)

  const openInvestmentForEdit = (investment: Investment) => {
    setError('')
    setEditName(investment.name)
    setEditType(investment.type)
    setEditingInvestment(investment)
  }

  const openOperationForEdit = (investment: Investment, operation: InvestmentOperation) => {
    setError('')
    setEditAmount(String(operation.amount))
    setEditDate(toDateInputValue(operation.date))
    setEditNotes(operation.notes ?? '')
    setEditingOperation({ investment, operation })
  }

  const openOperationForCreate = (investment: Investment) => {
    setError('')
    setAmountError('')
    setMovementError('')
    setTransactionId('')
    setAmount('')
    setTarget(investment)
  }

  const openCreateDialog = () => {
    setError('')
    setCreateOpen(true)
  }

  return {
    createOpen,
    setCreateOpen,
    target,
    setTarget,
    name,
    setName,
    type,
    setType,
    operationType,
    setOperationType,
    amount,
    setAmount,
    transactionId,
    setTransactionId,
    matchingKey,
    hasMovementCategory: Boolean(investmentSettings?.categoryId),
    settingsLoading,
    matchingTransactions,
    matchingError,
    matchingLoading,
    retryMatching,
    error,
    setError,
    saving,
    setSaving,
    editingInvestment,
    setEditingInvestment,
    editingOperation,
    setEditingOperation,
    deletingInvestment,
    setDeletingInvestment,
    deletingOperation,
    setDeletingOperation,
    completingInvestment,
    setCompletingInvestment,
    editName,
    setEditName,
    editType,
    setEditType,
    editAmount,
    setEditAmount,
    editDate,
    setEditDate,
    editNotes,
    setEditNotes,
    amountError,
    setAmountError,
    movementError,
    setMovementError,
    amountInputRef,
    movementInputRef,
    openInvestmentForEdit,
    openOperationForEdit,
    openOperationForCreate,
    openCreateDialog,
    openInvestmentForDelete: (investment: Investment) => {
      setError('')
      setDeletingInvestment(investment)
    },
    openOperationForDelete: (investment: Investment, operation: InvestmentOperation) => {
      setError('')
      setDeletingOperation({ investment, operation })
    },
    openInvestmentForCompletion: (investment: Investment) => {
      setError('')
      setCompletingInvestment(investment)
    }
  }
}

export default useInvestmentDialogState
