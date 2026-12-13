import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'
import { format } from 'utils'
import type { InvestmentDialogsProps } from './types'

type CompleteProps = Pick<InvestmentDialogsProps,
  'completingInvestment' | 'setCompletingInvestment' | 'saving' | 'error' | 'completeInvestment'
>

export const CompleteInvestmentDialog = ({
  completingInvestment,
  setCompletingInvestment,
  saving,
  error,
  completeInvestment
}: CompleteProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(completingInvestment)} onClose={() => { if (!saving) setCompletingInvestment(null) }}>
    <DialogTitle>Finalizar inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={1} sx={{ pt: 1 }}>
        <Typography>Se marcará «{completingInvestment?.name}» como finalizada. El histórico de operaciones se conservará.</Typography>
        {completingInvestment && completingInvestment.returnGenerated > completingInvestment.returnCollected && (
          <Alert severity='warning'>
            Hay {format.euro(completingInvestment.returnGenerated - completingInvestment.returnCollected)} de rendimientos generados pendientes de cobro. Puedes finalizar igualmente; este aviso no bloquea el cierre.
          </Alert>
        )}
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setCompletingInvestment(null)}>Cancelar</Button>
      <Button disabled={saving} onClick={completeInvestment}>Finalizar inversión</Button>
    </DialogActions>
  </Dialog>
)

type DeleteProps = Pick<InvestmentDialogsProps,
  'deletingInvestment' | 'setDeletingInvestment' | 'deletingOperation' | 'setDeletingOperation' |
  'saving' | 'labels' | 'error' | 'removeInvestment' | 'removeOperation'
>

export const DeleteInvestmentDialog = ({
  deletingInvestment,
  setDeletingInvestment,
  deletingOperation,
  setDeletingOperation,
  saving,
  labels,
  error,
  removeInvestment,
  removeOperation
}: DeleteProps) => {
  const isInvestmentDeletion = Boolean(deletingInvestment)
  const dialogOpen = isInvestmentDeletion || Boolean(deletingOperation)
  const operationLabel = deletingOperation ? labels[deletingOperation.operation.type] : ''

  const closeDialog = () => {
    if (saving) return
    setDeletingInvestment(null)
    setDeletingOperation(null)
  }

  return (
    <Dialog fullWidth maxWidth='sm' open={dialogOpen} onClose={closeDialog}>
      <DialogTitle>Confirmar eliminación</DialogTitle>
      <DialogContent>
        <Typography>
          {deletingInvestment
            ? `Se eliminará la inversión «${deletingInvestment.name}» y todo su histórico. Los movimientos bancarios vinculados no se modificarán.`
            : `Se eliminará la operación «${operationLabel}». El movimiento bancario vinculado permanecerá intacto.`}
        </Typography>
        {error && <Alert severity='error' sx={{ mt: 1 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button disabled={saving} onClick={closeDialog}>Cancelar</Button>
        <Button color='error' disabled={saving} onClick={isInvestmentDeletion ? removeInvestment : removeOperation}>Eliminar</Button>
      </DialogActions>
    </Dialog>
  )
}
