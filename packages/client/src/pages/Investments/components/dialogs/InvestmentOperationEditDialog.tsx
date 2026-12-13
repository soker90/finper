import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material'
import type { InvestmentOperationTarget } from 'types'

type Props = {
  operation: InvestmentOperationTarget | null
  onClose: () => void
  saving: boolean
  amount: string
  setAmount: (amount: string) => void
  date: string
  setDate: (date: string) => void
  notes: string
  setNotes: (notes: string) => void
  error: string
  onSave: () => void
}

const InvestmentOperationEditDialog = ({
  operation,
  onClose,
  saving,
  amount,
  setAmount,
  date,
  setDate,
  notes,
  setNotes,
  error,
  onSave
}: Props) => {
  const isLinked = Boolean(operation?.operation.transaction)
  const isAmountValid = Number(amount) > 0

  return (
    <Dialog fullWidth maxWidth='sm' open={Boolean(operation)} onClose={() => { if (!saving) onClose() }}>
      <DialogTitle>Editar operación</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label='Importe'
            type='number'
            value={amount}
            disabled={isLinked}
            onChange={(event) => setAmount(event.target.value)}
            helperText={isLinked
              ? 'El importe procede del movimiento bancario vinculado.'
              : 'Solo se pueden editar importes de rendimientos generados.'}
          />
          <TextField
            label='Fecha'
            type='date'
            value={date}
            disabled={isLinked}
            onChange={(event) => setDate(event.target.value)}
          />
          <TextField label='Notas' value={notes} onChange={(event) => setNotes(event.target.value)} />
          {error && <Alert severity='error'>{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={saving} onClick={onClose}>Cancelar</Button>
        <Button disabled={!isAmountValid || !date || saving} onClick={onSave}>Guardar</Button>
      </DialogActions>
    </Dialog>
  )
}

export default InvestmentOperationEditDialog
