import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'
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
}: CompleteProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(investment)} onClose={() => { if (!saving) onClose() }}>
    <DialogTitle>Finalizar inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={1} sx={{ pt: 1 }}>
        <Typography>Se marcará «{investment?.name}» como finalizada. El histórico de operaciones se conservará.</Typography>
        {investment && investment.returnGenerated > investment.returnCollected && (
          <Alert severity='warning'>
            Hay {format.euro(investment.returnGenerated - investment.returnCollected)} de rendimientos generados pendientes de cobro. Puedes finalizar igualmente; este aviso no bloquea el cierre.
          </Alert>
        )}
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={onClose}>Cancelar</Button>
      <Button disabled={saving} onClick={onComplete}>Finalizar inversión</Button>
    </DialogActions>
  </Dialog>
)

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

  const closeDialog = () => {
    if (saving) return
    onClose()
  }

  return (
    <Dialog fullWidth maxWidth='sm' open={dialogOpen} onClose={closeDialog}>
      <DialogTitle>Confirmar eliminación</DialogTitle>
      <DialogContent>
        <Typography>
          {investment
            ? `Se eliminará la inversión «${investment.name}» y todo su histórico. Los movimientos bancarios vinculados no se modificarán.`
            : `Se eliminará la operación «${operationLabel}». El movimiento bancario vinculado permanecerá intacto.`}
        </Typography>
        {error && <Alert severity='error' sx={{ mt: 1 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button disabled={saving} onClick={closeDialog}>Cancelar</Button>
        <Button color='error' disabled={saving} onClick={isInvestmentDeletion ? onDeleteInvestment : onDeleteOperation}>Eliminar</Button>
      </DialogActions>
    </Dialog>
  )
}
