import { Alert, Grid, Typography } from '@mui/material'
import { ModalGrid } from 'components'
import { format } from 'utils'
import type { Investment, InvestmentOperationTarget, InvestmentOperationType } from 'types'

type CompleteProps = {
  investment: Investment | null
  onClose: () => void
  saving: boolean
  error: string
  onComplete: () => void
}

export const CompleteInvestmentDialog = ({
  investment,
  onClose,
  saving,
  error,
  onComplete
}: CompleteProps) => {
  const handleClose = () => { if (!saving) onClose() }

  return (
    <ModalGrid
      show={Boolean(investment)}
      onClose={handleClose}
      title='Finalizar inversión'
      action={onComplete}
      actions={[
        { value: 'Cancelar', onClick: handleClose, disabled: saving },
        { value: 'Finalizar inversión', type: 'submit', variant: 'contained', disabled: saving }
      ]}
    >
      <Grid size={12}>
        <Typography>
          Se marcará «{investment?.name}» como finalizada. El histórico de operaciones se conservará.
        </Typography>
      </Grid>
      {investment && investment.returnGenerated > investment.returnCollected && (
        <Grid size={12}>
          <Alert severity='warning'>
            Hay {format.euro(investment.returnGenerated - investment.returnCollected)} de rendimientos generados pendientes de cobro. Puedes finalizar igualmente; este aviso no bloquea el cierre.
          </Alert>
        </Grid>
      )}
      {error && <Grid size={12}><Alert severity='error'>{error}</Alert></Grid>}
    </ModalGrid>
  )
}

type DeleteProps = {
  investment: Investment | null
  operation: InvestmentOperationTarget | null
  onClose: () => void
  saving: boolean
  labels: Record<InvestmentOperationType, string>
  error: string
  onDeleteInvestment: () => void
  onDeleteOperation: () => void
}

export const DeleteInvestmentDialog = ({
  investment,
  operation,
  onClose,
  saving,
  labels,
  error,
  onDeleteInvestment,
  onDeleteOperation
}: DeleteProps) => {
  const isInvestmentDeletion = Boolean(investment)
  const dialogOpen = isInvestmentDeletion || Boolean(operation)
  const operationLabel = operation ? labels[operation.operation.type] : ''
  const hasLinkedOperations = Boolean(investment?.operations.some(item => item.transaction))
  const closeDialog = () => {
    if (!saving) onClose()
  }

  return (
    <ModalGrid
      show={dialogOpen}
      onClose={closeDialog}
      title='Confirmar eliminación'
      action={isInvestmentDeletion ? onDeleteInvestment : onDeleteOperation}
      actions={[
        { value: 'Cancelar', onClick: closeDialog, disabled: saving },
        { value: 'Eliminar', type: 'submit', variant: 'contained', color: 'error', disabled: saving }
      ]}
    >
      <Grid size={12}>
        <Typography>
          {investment
            ? hasLinkedOperations
              ? `Se eliminará la inversión «${investment.name}», todas sus operaciones y los movimientos bancarios vinculados. Los saldos de las cuentas se ajustarán.`
              : `Se eliminará la inversión «${investment.name}» y su histórico de operaciones.`
            : operation?.operation.transaction
              ? `Se eliminará la operación «${operationLabel}» y se revertirá su efecto en el saldo de la cuenta. Si era la última operación vinculada, también se eliminará el movimiento bancario.`
              : `Se eliminará la operación «${operationLabel}».`}
        </Typography>
      </Grid>
      {error && <Grid size={12}><Alert severity='error'>{error}</Alert></Grid>}
    </ModalGrid>
  )
}
