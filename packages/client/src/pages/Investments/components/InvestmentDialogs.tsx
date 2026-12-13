import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import type { RefObject } from 'react'
import { format } from 'utils'

type Op = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'
type Operation = { _id: string, type: Op, amount: number, date: number, notes: string | null, transaction: string | null }
type Investment = { _id: string, name: string, type: string, status: 'active' | 'completed', contributed: number, recovered: number, outstanding: number, returnGenerated: number, returnCollected: number, operations: Operation[] }
type MatchingTransaction = { _id: string, date: number, amount: number, note: string | null }
type OperationTarget = { investment: Investment, operation: Operation }

type Props = {
  labels: Record<Op, string>
  saving: boolean
  error: string
  createOpen: boolean
  setCreateOpen: (value: boolean) => void
  name: string
  setName: (value: string) => void
  type: string
  setType: (value: string) => void
  create: () => void
  target: Investment | null
  setTarget: (value: Investment | null) => void
  op: Op
  setOp: (value: Op) => void
  amount: string
  setAmount: (value: string) => void
  transactionId: string
  setTransactionId: (value: string) => void
  matchingKey: string | null
  matchingTransactions: MatchingTransaction[]
  matchingError: unknown
  matchingLoading: boolean
  retryMatching: () => void
  amountError: string
  setAmountError: (value: string) => void
  movementError: string
  setMovementError: (value: string) => void
  amountInputRef: RefObject<HTMLInputElement | null>
  movementInputRef: RefObject<HTMLInputElement | null>
  addOp: () => void
  editingInvestment: Investment | null
  setEditingInvestment: (value: Investment | null) => void
  editName: string
  setEditName: (value: string) => void
  editType: string
  setEditType: (value: string) => void
  saveInvestment: () => void
  editingOperation: OperationTarget | null
  setEditingOperation: (value: OperationTarget | null) => void
  editAmount: string
  setEditAmount: (value: string) => void
  editDate: string
  setEditDate: (value: string) => void
  editNotes: string
  setEditNotes: (value: string) => void
  saveOperation: () => void
  deletingInvestment: Investment | null
  setDeletingInvestment: (value: Investment | null) => void
  deletingOperation: OperationTarget | null
  setDeletingOperation: (value: OperationTarget | null) => void
  removeInvestment: () => void
  removeOperation: () => void
  completingInvestment: Investment | null
  setCompletingInvestment: (value: Investment | null) => void
  completeInvestment: () => void
}

const investmentTypes = [
  ['private_loan', 'Préstamo privado'],
  ['deposit', 'Depósito'],
  ['treasury_bill', 'Letra del Tesoro'],
  ['fund', 'Fondo / inversión a largo plazo'],
  ['other', 'Otro']
]

type CompleteProps = Pick<Props, 'completingInvestment' | 'setCompletingInvestment' | 'saving' | 'error' | 'completeInvestment'>
const CompleteInvestmentDialog = ({ completingInvestment, setCompletingInvestment, saving, error, completeInvestment }: CompleteProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(completingInvestment)} onClose={() => { if (!saving) setCompletingInvestment(null) }}>
    <DialogTitle>Finalizar inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={1} sx={{ pt: 1 }}>
        <Typography>Se marcará «{completingInvestment?.name}» como finalizada. El histórico de operaciones se conservará.</Typography>
        {completingInvestment && completingInvestment.returnGenerated > completingInvestment.returnCollected && <Alert severity='warning'>Hay {format.euro(completingInvestment.returnGenerated - completingInvestment.returnCollected)} de rendimientos generados pendientes de cobro. Puedes finalizar igualmente; este aviso no bloquea el cierre.</Alert>}
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setCompletingInvestment(null)}>Cancelar</Button>
      <Button disabled={saving} onClick={completeInvestment}>Finalizar inversión</Button>
    </DialogActions>
  </Dialog>
)

type EditInvestmentProps = Pick<Props, 'editingInvestment' | 'setEditingInvestment' | 'saving' | 'editName' | 'setEditName' | 'editType' | 'setEditType' | 'error' | 'saveInvestment'>
const EditInvestmentDialog = ({ editingInvestment, setEditingInvestment, saving, editName, setEditName, editType, setEditType, error, saveInvestment }: EditInvestmentProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(editingInvestment)} onClose={() => { if (!saving) setEditingInvestment(null) }}>
    <DialogTitle>Editar inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <TextField label='Nombre' value={editName} onChange={(e) => setEditName(e.target.value)} />
        <TextField select label='Tipo' value={editType} onChange={(e) => setEditType(e.target.value)}>
          {investmentTypes.map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setEditingInvestment(null)}>Cancelar</Button>
      <Button disabled={!editName.trim() || saving} onClick={saveInvestment}>Guardar</Button>
    </DialogActions>
  </Dialog>
)

type EditOperationProps = Pick<Props, 'editingOperation' | 'setEditingOperation' | 'saving' | 'editAmount' | 'setEditAmount' | 'editDate' | 'setEditDate' | 'editNotes' | 'setEditNotes' | 'error' | 'saveOperation'>
const EditOperationDialog = ({ editingOperation, setEditingOperation, saving, editAmount, setEditAmount, editDate, setEditDate, editNotes, setEditNotes, error, saveOperation }: EditOperationProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(editingOperation)} onClose={() => { if (!saving) setEditingOperation(null) }}>
    <DialogTitle>Editar operación</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <TextField label='Importe' type='number' value={editAmount} disabled={Boolean(editingOperation?.operation.transaction)} onChange={(e) => setEditAmount(e.target.value)} helperText={editingOperation?.operation.transaction ? 'El importe procede del movimiento bancario vinculado.' : 'Solo se pueden editar importes de rendimientos generados.'} />
        <TextField label='Fecha' type='date' value={editDate} disabled={Boolean(editingOperation?.operation.transaction)} onChange={(e) => setEditDate(e.target.value)} />
        <TextField label='Notas' value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setEditingOperation(null)}>Cancelar</Button>
      <Button disabled={!Number(editAmount) || Number(editAmount) <= 0 || saving} onClick={saveOperation}>Guardar</Button>
    </DialogActions>
  </Dialog>
)

type DeleteProps = Pick<Props, 'deletingInvestment' | 'setDeletingInvestment' | 'deletingOperation' | 'setDeletingOperation' | 'saving' | 'labels' | 'error' | 'removeInvestment' | 'removeOperation'>
const DeleteInvestmentDialog = ({ deletingInvestment, setDeletingInvestment, deletingOperation, setDeletingOperation, saving, labels, error, removeInvestment, removeOperation }: DeleteProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(deletingInvestment || deletingOperation)} onClose={() => { if (!saving) { setDeletingInvestment(null); setDeletingOperation(null) } }}>
    <DialogTitle>Confirmar eliminación</DialogTitle>
    <DialogContent>
      <Typography>{deletingInvestment ? `Se eliminará la inversión «${deletingInvestment.name}» y todo su histórico. Los movimientos bancarios vinculados no se modificarán.` : `Se eliminará la operación «${deletingOperation ? labels[deletingOperation.operation.type] : ''}». El movimiento bancario vinculado permanecerá intacto.`}</Typography>
      {error && <Alert severity='error' sx={{ mt: 1 }}>{error}</Alert>}
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => { setDeletingInvestment(null); setDeletingOperation(null) }}>Cancelar</Button>
      <Button color='error' disabled={saving} onClick={deletingInvestment ? removeInvestment : removeOperation}>Eliminar</Button>
    </DialogActions>
  </Dialog>
)

type CreateProps = Pick<Props, 'createOpen' | 'setCreateOpen' | 'saving' | 'name' | 'setName' | 'type' | 'setType' | 'error' | 'create'>
const CreateInvestmentDialog = ({ createOpen, setCreateOpen, saving, name, setName, type, setType, error, create }: CreateProps) => (
  <Dialog fullWidth maxWidth='sm' open={createOpen} onClose={() => { if (!saving) setCreateOpen(false) }}>
    <DialogTitle>Nueva inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <TextField label='Nombre' value={name} onChange={(e) => setName(e.target.value)} />
        <TextField select label='Tipo' value={type} onChange={(e) => setType(e.target.value)}>
          {investmentTypes.map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setCreateOpen(false)}>Cancelar</Button>
      <Button disabled={!name.trim() || saving} onClick={create}>Crear</Button>
    </DialogActions>
  </Dialog>
)

type OperationDialogProps = Pick<Props, 'target' | 'setTarget' | 'saving' | 'labels' | 'op' | 'setOp' | 'transactionId' | 'setTransactionId' | 'amount' | 'setAmount' | 'matchingKey' | 'matchingError' | 'matchingLoading' | 'matchingTransactions' | 'retryMatching' | 'movementError' | 'setMovementError' | 'amountError' | 'setAmountError' | 'movementInputRef' | 'amountInputRef' | 'error' | 'addOp'>
const InvestmentOperationDialog = ({ target, setTarget, saving, labels, op, setOp, transactionId, setTransactionId, amount, setAmount, matchingKey, matchingError, matchingLoading, matchingTransactions, retryMatching, movementError, setMovementError, amountError, setAmountError, movementInputRef, amountInputRef, error, addOp }: OperationDialogProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(target)} onClose={() => { if (!saving) setTarget(null) }}>
    <DialogTitle>Registrar operación</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Typography>{target?.name}</Typography>
        <TextField select label='Operación' value={op} onChange={(e) => { setOp(e.target.value as Op); setTransactionId(''); setAmount(''); setAmountError(''); setMovementError('') }}>
          {Object.entries(labels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
        {matchingKey && Boolean(matchingError) && <Alert severity='error' action={<Button color='inherit' size='small' onClick={retryMatching}>Reintentar</Button>}>No se pudieron cargar los movimientos disponibles.</Alert>}
        {matchingKey && !matchingError && !matchingLoading && matchingTransactions.length === 0 && <Alert severity='info'>No hay movimientos disponibles para esta operación.</Alert>}
        {matchingKey && (
          <TextField
            inputRef={movementInputRef}
            select
            required
            label='Movimiento bancario'
            value={transactionId}
            error={Boolean(movementError)}
            helperText={movementError || (matchingLoading ? 'Cargando movimientos…' : undefined)}
            onChange={(e) => {
              setTransactionId(e.target.value)
              setMovementError('')
              setAmountError('')
              const selected = matchingTransactions.find((item) => item._id === e.target.value)
              if (selected) setAmount(String(selected.amount))
            }}
          >
            <MenuItem value='' disabled>Selecciona un movimiento</MenuItem>
            {matchingTransactions.map((item) => (
              <MenuItem key={item._id} value={item._id}>
                {new Date(item.date).toLocaleDateString()} · {format.euro(item.amount)} {item.note ?? ''}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField inputRef={amountInputRef} label='Importe' type='number' value={amount} error={Boolean(amountError)} onChange={(e) => { setAmount(e.target.value); setAmountError('') }} helperText={amountError || (transactionId ? 'Importe asignado de este movimiento; puedes repartirlo entre varias operaciones de la inversión.' : 'Introduce el importe del rendimiento generado.')} />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setTarget(null)}>Cancelar</Button>
      <Button disabled={!Number(amount) || Number(amount) <= 0 || (op !== 'return_generated' && !transactionId) || saving} onClick={addOp}>Guardar</Button>
    </DialogActions>
  </Dialog>
)

const InvestmentDialogs = (props: Props) => (
  <>
    <CompleteInvestmentDialog {...props} />
    <EditInvestmentDialog {...props} />
    <EditOperationDialog {...props} />
    <DeleteInvestmentDialog {...props} />
    <CreateInvestmentDialog {...props} />
    <InvestmentOperationDialog {...props} />
  </>
)

export default InvestmentDialogs
