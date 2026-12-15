import { Alert, Grid, TextField } from '@mui/material'
import { ModalGrid } from 'components'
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
  const handleClose = () => { if (!saving) onClose() }

  return (
    <ModalGrid
      show={Boolean(operation)}
      onClose={handleClose}
      title='Editar operación'
      action={onSave}
      actions={[
        { value: 'Cancelar', onClick: handleClose, disabled: saving },
        { value: 'Guardar', type: 'submit', variant: 'contained', disabled: !isAmountValid || !date || saving }
      ]}
    >
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          fullWidth
          size='small'
          label='Importe'
          type='number'
          value={amount}
          disabled={isLinked}
          onChange={(event) => setAmount(event.target.value)}
          helperText={isLinked
            ? 'El importe procede del movimiento bancario vinculado.'
            : 'Solo se pueden editar importes de rendimientos generados.'}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <TextField
          fullWidth
          size='small'
          label='Fecha'
          type='date'
          value={date}
          disabled={isLinked}
          onChange={(event) => setDate(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Grid>
      <Grid size={12}>
        <TextField
          fullWidth
          size='small'
          label='Notas'
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          multiline
          minRows={2}
        />
      </Grid>
      {error && <Grid size={12}><Alert severity='error'>{error}</Alert></Grid>}
    </ModalGrid>
  )
}

export default InvestmentOperationEditDialog
