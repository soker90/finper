import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import type { RefObject } from 'react'
import { format } from 'utils'
import type { Investment, InvestmentOperationType, MatchingTransaction } from 'types'

type OperationLabels = Record<InvestmentOperationType, string>

type OperationTypeProps = {
  labels: OperationLabels
  op: InvestmentOperationType
  setOp: (type: InvestmentOperationType) => void
  setTransactionId: (id: string) => void
  setAmount: (amount: string) => void
  setAmountError: (error: string) => void
  setMovementError: (error: string) => void
}

const OperationTypeField = ({ labels, op, setOp, setTransactionId, setAmount, setAmountError, setMovementError }: OperationTypeProps) => (
  <TextField
    select
    label='Operación'
    value={op}
    onChange={(event) => {
      setOp(event.target.value as InvestmentOperationType)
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

type MatchingFeedbackProps = {
  matchingKey: string | null
  matchingError: unknown
  matchingLoading: boolean
  settingsLoading: boolean
  hasMovementCategory: boolean
  onOpenSettings: () => void
  operationType: InvestmentOperationType
  matchingTransactions: MatchingTransaction[]
  retryMatching: () => void
}

const MatchingTransactionsFeedback = ({
  matchingKey,
  matchingError,
  matchingLoading,
  settingsLoading,
  hasMovementCategory,
  onOpenSettings,
  operationType,
  matchingTransactions,
  retryMatching
}: MatchingFeedbackProps) => {
  if (!matchingKey) return null
  if (matchingError) {
    return (
      <Alert severity='error' action={<Button color='inherit' size='small' onClick={retryMatching}>Reintentar</Button>}>
        No se pudieron cargar los movimientos disponibles.
      </Alert>
    )
  }
  if (!matchingLoading && !settingsLoading && matchingTransactions.length === 0) {
    if (operationType !== 'return_collected' && !hasMovementCategory) {
      return (
        <Alert severity='info' action={<Button color='inherit' size='small' onClick={onOpenSettings}>Configurar</Button>}>
          Configura la categoría no computable para identificar las aportaciones y recuperaciones.
        </Alert>
      )
    }

    return (
      <Alert severity='info'>
        {operationType === 'return_collected'
          ? 'No hay ingresos disponibles que coincidan. Deben tener importe positivo, no estar divididos y conservar saldo disponible.'
          : 'No hay movimientos disponibles que coincidan. Revisa la categoría configurada; deben tener importe positivo, no estar divididos y conservar saldo disponible.'}
      </Alert>
    )
  }
  return null
}

type MatchingSelectProps = {
  matchingKey: string | null
  matchingLoading: boolean
  matchingTransactions: MatchingTransaction[]
  movementError: string
  setMovementError: (error: string) => void
  setAmountError: (error: string) => void
  transactionId: string
  setTransactionId: (id: string) => void
  setAmount: (amount: string) => void
  movementInputRef: RefObject<HTMLInputElement | null>
}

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

type AmountFieldProps = {
  amount: string
  setAmount: (amount: string) => void
  amountError: string
  setAmountError: (error: string) => void
  transactionId: string
  amountInputRef: RefObject<HTMLInputElement | null>
}

type OperationAmountFieldProps = AmountFieldProps & { operationType: InvestmentOperationType }

const OperationAmountField = ({
  amount,
  setAmount,
  amountError,
  setAmountError,
  transactionId,
  amountInputRef,
  operationType
}: OperationAmountFieldProps) => {
  const isGeneratedReturn = operationType === 'return_generated'

  return (
    <TextField
      inputRef={amountInputRef}
      label={isGeneratedReturn ? 'Importe' : 'Importe a asignar'}
      type='number'
      value={amount}
      error={Boolean(amountError)}
      onChange={(event) => { setAmount(event.target.value); setAmountError('') }}
      helperText={amountError || (isGeneratedReturn
        ? 'Introduce el importe del rendimiento generado.'
        : transactionId
          ? 'Se ha rellenado con el saldo disponible del movimiento. Puedes reducirlo para repartirlo entre varias operaciones.'
          : 'Selecciona un movimiento para rellenar el saldo disponible. Puedes reducirlo si quieres repartirlo entre varias operaciones.')}
    />
  )
}

type Props = {
  target: Investment | null
  onClose: () => void
  saving: boolean
  labels: OperationLabels
  op: InvestmentOperationType
  setOp: (type: InvestmentOperationType) => void
  transactionId: string
  setTransactionId: (id: string) => void
  amount: string
  setAmount: (amount: string) => void
  matchingKey: string | null
  matchingError: unknown
  matchingLoading: boolean
  settingsLoading: boolean
  hasMovementCategory: boolean
  onOpenSettings: () => void
  matchingTransactions: MatchingTransaction[]
  retryMatching: () => void
  movementError: string
  setMovementError: (error: string) => void
  amountError: string
  setAmountError: (error: string) => void
  error: string
  onAdd: () => void
  amountInputRef: RefObject<HTMLInputElement | null>
  movementInputRef: RefObject<HTMLInputElement | null>
}

const InvestmentOperationDialog = ({
  target,
  onClose,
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
  settingsLoading,
  hasMovementCategory,
  onOpenSettings,
  matchingTransactions,
  retryMatching,
  movementError,
  setMovementError,
  amountError,
  setAmountError,
  error,
  onAdd,
  amountInputRef,
  movementInputRef
}: Props) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(target)} onClose={() => { if (!saving) onClose() }}>
    <DialogTitle>Registrar operación</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Typography>{target?.name}</Typography>
        <OperationTypeField labels={labels} op={op} setOp={setOp} setTransactionId={setTransactionId} setAmount={setAmount} setAmountError={setAmountError} setMovementError={setMovementError} />
        <MatchingTransactionsFeedback
          matchingKey={matchingKey}
          matchingError={matchingError}
          matchingLoading={matchingLoading}
          settingsLoading={settingsLoading}
          hasMovementCategory={hasMovementCategory}
          onOpenSettings={onOpenSettings}
          operationType={op}
          matchingTransactions={matchingTransactions}
          retryMatching={retryMatching}
        />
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
        <OperationAmountField
          amount={amount}
          setAmount={setAmount}
          amountError={amountError}
          setAmountError={setAmountError}
          transactionId={transactionId}
          amountInputRef={amountInputRef}
          operationType={op}
        />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={onClose}>Cancelar</Button>
      <Button disabled={!Number(amount) || Number(amount) <= 0 || (op !== 'return_generated' && !transactionId) || saving} onClick={onAdd}>Guardar</Button>
    </DialogActions>
  </Dialog>
)

export default InvestmentOperationDialog
