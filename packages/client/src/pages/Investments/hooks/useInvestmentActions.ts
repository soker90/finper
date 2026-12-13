import {
  addInvestment,
  addInvestmentOperation,
  deleteInvestmentApi,
  deleteInvestmentOperation,
  editInvestmentApi,
  editInvestmentOperation
} from 'services/apiService'
import type { KeyedMutator } from 'swr'
import { toOptionalTimestamp } from '../utils'
import type { Investment } from 'types'
import type useInvestmentDialogState from './useInvestmentDialogState'

type DialogState = ReturnType<typeof useInvestmentDialogState>
type Props = {
  state: DialogState
  mutateInvestments: KeyedMutator<Investment[]>
}

const useInvestmentActions = ({ state, mutateInvestments }: Props) => {
  const runMutation = async ({
    request,
    onSuccess,
    onError,
    failureMessage
  }: {
    request: () => Promise<{ error?: string }>
    onSuccess: () => void
    onError?: (message: string) => void
    failureMessage: string
  }) => {
    state.setSaving(true)
    try {
      const result = await request()
      if (result.error) {
        const handleError = onError ?? state.setError
        handleError(result.error)
        return
      }

      await mutateInvestments()
      state.setError('')
      onSuccess()
    } catch {
      state.setError(failureMessage)
    } finally {
      state.setSaving(false)
    }
  }

  const handleOperationError = (message: string) => {
    state.setError(message)
    const errorMessage = message.toLowerCase()
    if (errorMessage.includes('movimiento')) {
      state.setMovementError(message)
      state.movementInputRef.current?.focus()
    } else if (errorMessage.includes('recuperación') || errorMessage.includes('importe') || errorMessage.includes('saldo disponible')) {
      state.setAmountError(message)
      state.amountInputRef.current?.focus()
    }
  }

  const createInvestment = () => runMutation({
    request: () => addInvestment({ name: state.name, type: state.type, startDate: Date.now() }),
    onSuccess: () => state.setCreateOpen(false),
    failureMessage: 'No se pudo crear la inversión.'
  })

  const addOperation = () => {
    const investment = state.target
    if (!investment) return Promise.resolve()

    return runMutation({
      request: () => addInvestmentOperation(investment._id, {
        type: state.operationType,
        amount: Number(state.amount),
        date: Date.now(),
        transactionId: state.transactionId || undefined
      }),
      onSuccess: () => {
        state.setAmountError('')
        state.setMovementError('')
        state.setTarget(null)
      },
      onError: handleOperationError,
      failureMessage: 'No se pudo registrar la operación.'
    })
  }

  const saveInvestment = () => {
    const investment = state.editingInvestment
    if (!investment) return Promise.resolve()

    return runMutation({
      request: () => editInvestmentApi(investment._id, {
        name: state.editName,
        type: state.editType
      }),
      onSuccess: () => state.setEditingInvestment(null),
      failureMessage: 'No se pudieron guardar los cambios de la inversión.'
    })
  }

  const saveOperation = () => {
    const editingOperation = state.editingOperation
    if (!editingOperation) return Promise.resolve()

    return runMutation({
      request: () => editInvestmentOperation(
        editingOperation.investment._id,
        editingOperation.operation._id,
        {
          amount: Number(state.editAmount),
          date: toOptionalTimestamp(state.editDate, editingOperation.operation.date),
          notes: state.editNotes
        }
      ),
      onSuccess: () => state.setEditingOperation(null),
      failureMessage: 'No se pudo guardar la operación.'
    })
  }

  const removeInvestment = () => {
    const investment = state.deletingInvestment
    if (!investment) return Promise.resolve()

    return runMutation({
      request: () => deleteInvestmentApi(investment._id),
      onSuccess: () => state.setDeletingInvestment(null),
      failureMessage: 'No se pudo eliminar la inversión.'
    })
  }

  const completeInvestment = () => {
    const investment = state.completingInvestment
    if (!investment) return Promise.resolve()

    return runMutation({
      request: () => editInvestmentApi(investment._id, { status: 'completed' }),
      onSuccess: () => state.setCompletingInvestment(null),
      failureMessage: 'No se pudo finalizar la inversión.'
    })
  }

  const removeOperation = () => {
    const deletingOperation = state.deletingOperation
    if (!deletingOperation) return Promise.resolve()

    return runMutation({
      request: () => deleteInvestmentOperation(
        deletingOperation.investment._id,
        deletingOperation.operation._id
      ),
      onSuccess: () => state.setDeletingOperation(null),
      failureMessage: 'No se pudo eliminar la operación.'
    })
  }

  return {
    createInvestment,
    addOperation,
    saveInvestment,
    saveOperation,
    removeInvestment,
    removeOperation,
    completeInvestment
  }
}

export default useInvestmentActions
