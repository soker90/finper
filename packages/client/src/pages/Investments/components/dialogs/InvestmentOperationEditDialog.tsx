import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material'
import type { InvestmentDialogsProps } from './types'

type Props = Pick<InvestmentDialogsProps,
  'editingOperation' | 'setEditingOperation' | 'saving' | 'editAmount' | 'setEditAmount' |
  'editDate' | 'setEditDate' | 'editNotes' | 'setEditNotes' | 'error' | 'saveOperation'
>

const InvestmentOperationEditDialog = ({
  editingOperation,
  setEditingOperation,
  saving,
  editAmount,
  setEditAmount,
  editDate,
  setEditDate,
  editNotes,
  setEditNotes,
  error,
  saveOperation
}: Props) => {
  const isLinked = Boolean(editingOperation?.operation.transaction)
  const isAmountValid = Number(editAmount) > 0

  return (
    <Dialog fullWidth maxWidth='sm' open={Boolean(editingOperation)} onClose={() => { if (!saving) setEditingOperation(null) }}>
      <DialogTitle>Editar operación</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label='Importe'
            type='number'
            value={editAmount}
            disabled={isLinked}
            onChange={(event) => setEditAmount(event.target.value)}
            helperText={isLinked
              ? 'El importe procede del movimiento bancario vinculado.'
              : 'Solo se pueden editar importes de rendimientos generados.'}
          />
          <TextField
            label='Fecha'
            type='date'
            value={editDate}
            disabled={isLinked}
            onChange={(event) => setEditDate(event.target.value)}
          />
          <TextField label='Notas' value={editNotes} onChange={(event) => setEditNotes(event.target.value)} />
          {error && <Alert severity='error'>{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={saving} onClick={() => setEditingOperation(null)}>Cancelar</Button>
        <Button disabled={!isAmountValid || !editDate || saving} onClick={saveOperation}>Guardar</Button>
      </DialogActions>
    </Dialog>
  )
}

export default InvestmentOperationEditDialog
