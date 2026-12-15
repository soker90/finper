import { CompleteInvestmentDialog, DeleteInvestmentDialog } from './dialogs/InvestmentConfirmationDialogs'
import { CreateInvestmentDialog, EditInvestmentDialog } from './dialogs/InvestmentFormDialogs'
import InvestmentOperationDialog from './dialogs/InvestmentOperationDialog'
import InvestmentOperationEditDialog from './dialogs/InvestmentOperationEditDialog'
import { operationLabels } from '../constants'
import type useInvestmentActions from '../hooks/useInvestmentActions'
import type useInvestmentDialogState from '../hooks/useInvestmentDialogState'

type Props = {
  state: ReturnType<typeof useInvestmentDialogState>
  actions: ReturnType<typeof useInvestmentActions>
  onOpenSettings: () => void
}

const InvestmentDialogs = ({ state, actions, onOpenSettings }: Props) => {
  const handleCompleteInvestment = actions.completeInvestment
  const handleSaveInvestment = actions.saveInvestment
  const handleSaveOperation = actions.saveOperation
  const handleDeleteInvestment = actions.removeInvestment
  const handleDeleteOperation = actions.removeOperation
  const handleCreateInvestment = actions.createInvestment
  const handleAddOperation = actions.addOperation

  return (
    <>
      <CompleteInvestmentDialog
        investment={state.completingInvestment}
        onClose={() => state.setCompletingInvestment(null)}
        saving={state.saving}
        error={state.error}
        onComplete={handleCompleteInvestment}
      />
      <EditInvestmentDialog
        open={Boolean(state.editingInvestment)}
        onClose={() => state.setEditingInvestment(null)}
        saving={state.saving}
        error={state.error}
        onSave={handleSaveInvestment}
        editName={state.editName}
        setEditName={state.setEditName}
        editType={state.editType}
        setEditType={state.setEditType}
      />
      <InvestmentOperationEditDialog
        operation={state.editingOperation}
        onClose={() => state.setEditingOperation(null)}
        saving={state.saving}
        amount={state.editAmount}
        setAmount={state.setEditAmount}
        date={state.editDate}
        setDate={state.setEditDate}
        notes={state.editNotes}
        setNotes={state.setEditNotes}
        error={state.error}
        onSave={handleSaveOperation}
      />
      <DeleteInvestmentDialog
        investment={state.deletingInvestment}
        operation={state.deletingOperation}
        onClose={() => {
          state.setDeletingInvestment(null)
          state.setDeletingOperation(null)
        }}
        saving={state.saving}
        labels={operationLabels}
        error={state.error}
        onDeleteInvestment={handleDeleteInvestment}
        onDeleteOperation={handleDeleteOperation}
      />
      <CreateInvestmentDialog
        open={state.createOpen}
        onClose={() => state.setCreateOpen(false)}
        saving={state.saving}
        name={state.name}
        setName={state.setName}
        type={state.type}
        setType={state.setType}
        error={state.error}
        onCreate={handleCreateInvestment}
      />
      <InvestmentOperationDialog
        target={state.target}
        onClose={() => state.setTarget(null)}
        saving={state.saving}
        labels={operationLabels}
        op={state.operationType}
        setOp={state.setOperationType}
        transactionId={state.transactionId}
        setTransactionId={state.setTransactionId}
        amount={state.amount}
        setAmount={state.setAmount}
        matchingKey={state.matchingKey}
        matchingError={state.matchingError}
        matchingLoading={state.matchingLoading}
        settingsLoading={state.settingsLoading}
        hasMovementCategory={state.hasMovementCategory}
        onOpenSettings={onOpenSettings}
        matchingTransactions={state.matchingTransactions}
        retryMatching={state.retryMatching}
        movementError={state.movementError}
        setMovementError={state.setMovementError}
        amountError={state.amountError}
        setAmountError={state.setAmountError}
        error={state.error}
        onAdd={handleAddOperation}
        amountInputRef={state.amountInputRef}
        movementInputRef={state.movementInputRef}
      />
    </>
  )
}

export default InvestmentDialogs
