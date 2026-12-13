import { CompleteInvestmentDialog, DeleteInvestmentDialog } from './dialogs/InvestmentConfirmationDialogs'
import { CreateInvestmentDialog, EditInvestmentDialog } from './dialogs/InvestmentFormDialogs'
import InvestmentOperationDialog from './dialogs/InvestmentOperationDialog'
import InvestmentOperationEditDialog from './dialogs/InvestmentOperationEditDialog'
import { operationLabels } from '../constants'
import type { InvestmentDialogsProps as DialogViewProps } from './dialogs/types'
import type useInvestmentActions from '../hooks/useInvestmentActions'
import type useInvestmentDialogState from '../hooks/useInvestmentDialogState'

type Props = {
  state: ReturnType<typeof useInvestmentDialogState>
  actions: ReturnType<typeof useInvestmentActions>
}

const InvestmentDialogs = ({ state, actions }: Props) => {
  const dialogProps: DialogViewProps = {
    labels: operationLabels,
    saving: state.saving,
    error: state.error,
    createOpen: state.createOpen,
    setCreateOpen: state.setCreateOpen,
    name: state.name,
    setName: state.setName,
    type: state.type,
    setType: state.setType,
    create: actions.createInvestment,
    target: state.target,
    setTarget: state.setTarget,
    op: state.operationType,
    setOp: state.setOperationType,
    amount: state.amount,
    setAmount: state.setAmount,
    transactionId: state.transactionId,
    setTransactionId: state.setTransactionId,
    matchingKey: state.matchingKey,
    matchingTransactions: state.matchingTransactions,
    matchingError: state.matchingError,
    matchingLoading: state.matchingLoading,
    retryMatching: state.retryMatching,
    amountError: state.amountError,
    setAmountError: state.setAmountError,
    movementError: state.movementError,
    setMovementError: state.setMovementError,
    amountInputRef: state.amountInputRef,
    movementInputRef: state.movementInputRef,
    addOp: actions.addOperation,
    editingInvestment: state.editingInvestment,
    setEditingInvestment: state.setEditingInvestment,
    editName: state.editName,
    setEditName: state.setEditName,
    editType: state.editType,
    setEditType: state.setEditType,
    saveInvestment: actions.saveInvestment,
    editingOperation: state.editingOperation,
    setEditingOperation: state.setEditingOperation,
    editAmount: state.editAmount,
    setEditAmount: state.setEditAmount,
    editDate: state.editDate,
    setEditDate: state.setEditDate,
    editNotes: state.editNotes,
    setEditNotes: state.setEditNotes,
    saveOperation: actions.saveOperation,
    deletingInvestment: state.deletingInvestment,
    setDeletingInvestment: state.setDeletingInvestment,
    deletingOperation: state.deletingOperation,
    setDeletingOperation: state.setDeletingOperation,
    removeInvestment: actions.removeInvestment,
    removeOperation: actions.removeOperation,
    completingInvestment: state.completingInvestment,
    setCompletingInvestment: state.setCompletingInvestment,
    completeInvestment: actions.completeInvestment
  }

  return (
    <>
      <CompleteInvestmentDialog {...dialogProps} />
      <EditInvestmentDialog {...dialogProps} />
      <InvestmentOperationEditDialog {...dialogProps} />
      <DeleteInvestmentDialog {...dialogProps} />
      <CreateInvestmentDialog {...dialogProps} />
      <InvestmentOperationDialog {...dialogProps} />
    </>
  )
}

export default InvestmentDialogs
