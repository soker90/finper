import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import type { RefObject } from 'react'
import { format } from 'utils'
import type { InvestmentDialogsProps } from './types'

type OperationTypeProps = Pick<InvestmentDialogsProps,
  'labels' | 'op' | 'setOp' | 'setTransactionId' | 'setAmount' | 'setAmountError' | 'setMovementError'
>

const OperationTypeField = ({ labels, op, setOp, setTransactionId, setAmount, setAmountError, setMovementError }: OperationTypeProps) => (
  <TextField
    select
    label='Operación'
    value={op}
    onChange={(event) => {
      setOp(event.target.value as InvestmentDialogsProps['op'])
      setTransactionId('')
      setAmount('')
      setAmountError('')
      setMovementError('')
    }}
  >
    {Object.entries(labels).map(([value, label]) => (
      <MenuItem key={value} value={value}>{label}</MenuItem>
    ))}
  </TextField>
)

type MatchingFeedbackProps = Pick<InvestmentDialogsProps,
  'matchingKey' | 'matchingError' | 'matchingLoading' | 'matchingTransactions' | 'retryMatching'
>

const MatchingTransactionsFeedback = ({ matchingKey, matchingError, matchingLoading, matchingTransactions, retryMatching }: MatchingFeedbackProps) => {
  if (!matchingKey) return null
  if (matchingError) {
    return (
      <Alert severity='error' action={<Button color='inherit' size='small' onClick={retryMatching}>Reintentar</Button>}>
        No se pudieron cargar los movimientos disponibles.
      </Alert>
    )
  }
  if (!matchingLoading && matchingTransactions.length === 0) {
    return <Alert severity='info'>No hay movimientos disponibles para esta operación.</Alert>
  }
  return null
}

type MatchingSelectProps = Pick<InvestmentDialogsProps,
  'matchingKey' | 'matchingLoading' | 'matchingTransactions' | 'movementError' |
  'setMovementError' | 'setAmountError' | 'transactionId' | 'setTransactionId' | 'setAmount'
> & { movementInputRef: RefObject<HTMLInputElement | null> }

const MatchingTransactionField = ({
  matchingKey,
  matchingLoading,
  matchingTransactions,
  movementError,
  setMovementError,
  setAmountError,
  transactionId,
  setTransactionId,
  setAmount,
  movementInputRef
}: MatchingSelectProps) => {
  if (!matchingKey) return null

  const handleChange = (value: string) => {
    setTransactionId(value)
    setMovementError('')
    setAmountError('')
    const selectedTransaction = matchingTransactions.find((transaction) => transaction._id === value)
    if (selectedTransaction) setAmount(String(selectedTransaction.amount))
  }

  return (
    <TextField
      inputRef={movementInputRef}
      select
      required
      label='Movimiento bancario'
      value={transactionId}
      error={Boolean(movementError)}
      helperText={movementError || (matchingLoading ? 'Cargando movimientos…' : undefined)}
      onChange={(event) => handleChange(event.target.value)}
    >
      <MenuItem value='' disabled>Selecciona un movimiento</MenuItem>
      {matchingTransactions.map((transaction) => (
        <MenuItem key={transaction._id} value={transaction._id}>
          {new Date(transaction.date).toLocaleDateString()} · {format.euro(transaction.amount)} {transaction.note ?? ''}
        </MenuItem>
      ))}
    </TextField>
  )
}

type AmountFieldProps = Pick<InvestmentDialogsProps,
  'amount' | 'setAmount' | 'amountError' | 'setAmountError' | 'transactionId'
> & { amountInputRef: RefObject<HTMLInputElement | null> }

const OperationAmountField = ({ amount, setAmount, amountError, setAmountError, transactionId, amountInputRef }: AmountFieldProps) => (
  <TextField
    inputRef={amountInputRef}
    label='Importe'
    type='number'
    value={amount}
    error={Boolean(amountError)}
    onChange={(event) => { setAmount(event.target.value); setAmountError('') }}
    helperText={amountError || (transactionId
      ? 'Importe asignado de este movimiento; puedes repartirlo entre varias operaciones de la inversión.'
      : 'Introduce el importe del rendimiento generado.')}
  />
)

type Props = Pick<InvestmentDialogsProps,
  'target' | 'setTarget' | 'saving' | 'labels' | 'op' | 'setOp' | 'transactionId' | 'setTransactionId' |
  'amount' | 'setAmount' | 'matchingKey' | 'matchingError' | 'matchingLoading' | 'matchingTransactions' |
  'retryMatching' | 'movementError' | 'setMovementError' | 'amountError' | 'setAmountError' | 'error' | 'addOp'
> & {
  amountInputRef: RefObject<HTMLInputElement | null>
  movementInputRef: RefObject<HTMLInputElement | null>
}

const InvestmentOperationDialog = ({
  target,
  setTarget,
  saving,
  labels,
  op,
  setOp,
  transactionId,
  setTransactionId,
  amount,
  setAmount,
  matchingKey,
  matchingError,
  matchingLoading,
  matchingTransactions,
  retryMatching,
  movementError,
  setMovementError,
  amountError,
  setAmountError,
  error,
  addOp,
  amountInputRef,
  movementInputRef
}: Props) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(target)} onClose={() => { if (!saving) setTarget(null) }}>
    <DialogTitle>Registrar operación</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Typography>{target?.name}</Typography>
        <OperationTypeField labels={labels} op={op} setOp={setOp} setTransactionId={setTransactionId} setAmount={setAmount} setAmountError={setAmountError} setMovementError={setMovementError} />
        <MatchingTransactionsFeedback matchingKey={matchingKey} matchingError={matchingError} matchingLoading={matchingLoading} matchingTransactions={matchingTransactions} retryMatching={retryMatching} />
        <MatchingTransactionField
          matchingKey={matchingKey}
          matchingLoading={matchingLoading}
          matchingTransactions={matchingTransactions}
          movementError={movementError}
          setMovementError={setMovementError}
          setAmountError={setAmountError}
          transactionId={transactionId}
          setTransactionId={setTransactionId}
          setAmount={setAmount}
          movementInputRef={movementInputRef}
        />
        <OperationAmountField amount={amount} setAmount={setAmount} amountError={amountError} setAmountError={setAmountError} transactionId={transactionId} amountInputRef={amountInputRef} />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setTarget(null)}>Cancelar</Button>
      <Button disabled={!Number(amount) || Number(amount) <= 0 || (op !== 'return_generated' && !transactionId) || saving} onClick={addOp}>Guardar</Button>
    </DialogActions>
  </Dialog>
)

export default InvestmentOperationDialog
