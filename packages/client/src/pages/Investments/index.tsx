import { useRef, useState } from 'react'
import useSWR from 'swr'
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { PlusOutlined } from '@ant-design/icons'
import { HeaderButtons, LoadingList } from 'components'
import { INVESTMENTS } from 'constants/api-paths'
import { addInvestment, addInvestmentOperation, saveInvestmentSettings, editInvestmentApi, deleteInvestmentApi, editInvestmentOperation, deleteInvestmentOperation } from 'services/apiService'
import { format } from 'utils'
import { useCategories } from 'hooks/useCategories'
type Op = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'
type Investment = { _id: string, name: string, type: string, contributed: number, recovered: number, outstanding: number, returnGenerated: number, returnCollected: number, operations: Array<{ _id: string, type: Op, amount: number, date: number, notes: string | null, transaction: string | null }> }
const labels: Record<Op, string> = { contribution: 'Aportación', capital_recovery: 'Recuperación de capital', return_generated: 'Rendimiento generado', return_collected: 'Rendimiento cobrado' }
export default function Investments () {
  const { data = [], error: loadError, isLoading, mutate } = useSWR<Investment[]>(INVESTMENTS)
  const { categories } = useCategories()
  const { data: settings, mutate: mutateSettings } = useSWR<{ categoryId: string }>(`${INVESTMENTS}/settings`)
  const [createOpen, setCreateOpen] = useState(false)
  const [target, setTarget] = useState<Investment | null>(null)
  const [name, setName] = useState('')
  const [type, setType] = useState('other')
  const [op, setOp] = useState<Op>('contribution')
  const [amount, setAmount] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const matchingKey = target && ['contribution', 'capital_recovery', 'return_collected'].includes(op) ? `${INVESTMENTS}/${target._id}/matching-transactions?type=${op}` : null
  const { data: matchingTransactions = [] } = useSWR<Array<{ _id: string, date: number, amount: number, note: string | null }>>(matchingKey)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [settingsError, setSettingsError] = useState('')
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null)
  const [editingOperation, setEditingOperation] = useState<{ investment: Investment, operation: Investment['operations'][number] } | null>(null)
  const [deletingInvestment, setDeletingInvestment] = useState<Investment | null>(null)
  const [deletingOperation, setDeletingOperation] = useState<{ investment: Investment, operation: Investment['operations'][number] } | null>(null)
  const [editName, setEditName] = useState('')
  const [editType, setEditType] = useState('other')
  const [editAmount, setEditAmount] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [amountError, setAmountError] = useState('')
  const [movementError, setMovementError] = useState('')
  const amountInputRef = useRef<HTMLInputElement>(null)
  const movementInputRef = useRef<HTMLInputElement>(null)
  const finish = async (result: { error?: string, data?: unknown }) => {
    setSaving(false)
    if (result.error) {
      setError(result.error)
      if (result.error.toLowerCase().includes('recuperación')) {
        setMovementError(result.error)
        movementInputRef.current?.focus()
      } else if (result.error.toLowerCase().includes('importe')) {
        setAmountError(result.error)
        amountInputRef.current?.focus()
      }
    } else {
      setError('')
      setAmountError('')
      setMovementError('')
      setCreateOpen(false)
      setTarget(null)
      await mutate()
    }
  }
  const create = async () => {
    setSaving(true)
    try {
      await finish(await addInvestment({ name, type, startDate: Date.now() }))
    } catch {
      setError('No se pudo crear la inversión.')
    } finally {
      setSaving(false)
    }
  }

  const addOp = async () => {
    if (!target) return
    setSaving(true)
    try {
      await finish(await addInvestmentOperation(target._id, { type: op, amount: Number(amount), date: Date.now(), transactionId: transactionId || undefined }))
    } catch {
      setError('No se pudo registrar la operación.')
    } finally {
      setSaving(false)
    }
  }
  const saveSettings = async (categoryId: string) => { const result = await saveInvestmentSettings(categoryId); setSettingsError(result.error ?? ''); if (!result.error) await mutateSettings() }
  const saveInvestment = async () => {
    if (!editingInvestment) return
    setSaving(true)
    try {
      const result = await editInvestmentApi(editingInvestment._id, { name: editName, type: editType })
      if (result.error) setError(result.error)
      else { setEditingInvestment(null); await mutate() }
    } catch { setError('No se pudo guardar la inversión.') } finally { setSaving(false) }
  }
  const saveOperation = async () => {
    if (!editingOperation) return
    setSaving(true)
    try {
      const result = await editInvestmentOperation(editingOperation.investment._id, editingOperation.operation._id, { amount: Number(editAmount), date: editDate ? new Date(editDate).getTime() : undefined, notes: editNotes })
      if (result.error) setError(result.error)
      else { setEditingOperation(null); await mutate() }
    } catch { setError('No se pudo guardar la operación.') } finally { setSaving(false) }
  }
  const removeInvestment = async () => {
    if (!deletingInvestment) return
    setSaving(true)
    try {
      const result = await deleteInvestmentApi(deletingInvestment._id)
      if (result.error) setError(result.error)
      else { setDeletingInvestment(null); await mutate() }
    } catch { setError('No se pudo eliminar la inversión.') } finally { setSaving(false) }
  }
  const removeOperation = async () => {
    if (!deletingOperation) return
    setSaving(true)
    try {
      const result = await deleteInvestmentOperation(deletingOperation.investment._id, deletingOperation.operation._id)
      if (result.error) setError(result.error)
      else { setDeletingOperation(null); await mutate() }
    } catch { setError('No se pudo eliminar la operación.') } finally { setSaving(false) }
  }
  if (isLoading) return <LoadingList />
  if (loadError) return <Alert severity='error' action={<Button onClick={() => mutate()}>Reintentar</Button>}>No se pudieron cargar las inversiones.</Alert>
  const totals = data.reduce((a, i) => ({ contributed: a.contributed + i.contributed, recovered: a.recovered + i.recovered, outstanding: a.outstanding + i.outstanding, generated: a.generated + i.returnGenerated, collected: a.collected + i.returnCollected }), { contributed: 0, recovered: 0, outstanding: 0, generated: 0, collected: 0 })
  const summary = [['Capital aportado', totals.contributed], ['Capital recuperado', totals.recovered], ['Capital pendiente', totals.outstanding], ['Rendimiento generado', totals.generated], ['Rendimiento cobrado', totals.collected]] as const
  return (
    <>
      <HeaderButtons buttons={[{ Icon: PlusOutlined, title: 'Nueva inversión', onClick: () => { if (!saving) { setError(''); setCreateOpen(true) } } }]} desktopSx={{ marginTop: -7 }} />
      <Card sx={{ mb: 2 }}><CardContent><Typography variant='subtitle1'>Categoría no computable</Typography><Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>Se utilizará para identificar aportaciones y recuperaciones en los movimientos bancarios.</Typography><TextField select fullWidth size='small' label='Categoría' value={settings?.categoryId ?? ''} onChange={(e) => saveSettings(e.target.value)}><MenuItem value='' disabled>Selecciona una categoría</MenuItem>{categories.filter((category) => category.type === 'not_computable').map((category) => <MenuItem key={category._id} value={category._id}>{category.name}</MenuItem>)}</TextField>{settingsError && <Alert severity='error' sx={{ mt: 1 }}>{settingsError}</Alert>}</CardContent></Card>
      <Grid container spacing={2} sx={{ mb: 2 }}>{summary.map(([label, value]) => <Grid key={label} size={{ xs: 12, sm: 6, md: 4 }}><Card><CardContent><Typography color='text.secondary'>{label}</Typography><Typography variant='h5'>{format.euro(value)}</Typography></CardContent></Card></Grid>)}</Grid>
      <Grid container spacing={2}>{data.map((item) => <Grid key={item._id} size={{ xs: 12, md: 6 }}><Card><CardContent><Stack spacing={1}><Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-between' }}><Typography variant='h6'>{item.name}</Typography><Stack direction='row' spacing={1}><Button size='small' onClick={() => { setError(''); setEditName(item.name); setEditType(item.type); setEditingInvestment(item) }}>Editar</Button><Button size='small' color='error' onClick={() => { setError(''); setDeletingInvestment(item) }}>Eliminar</Button></Stack></Stack><Typography color='text.secondary'>{item.type}</Typography>{[['Aportado', item.contributed], ['Recuperado', item.recovered], ['Pendiente', item.outstanding], ['Rendimiento generado', item.returnGenerated], ['Rendimiento cobrado', item.returnCollected]].map(([label, value]) => <Stack key={label} direction='row' sx={{ justifyContent: 'space-between' }}><Typography color='text.secondary'>{label}</Typography><Typography>{format.euro(value as number)}</Typography></Stack>)}<Typography variant='subtitle2' sx={{ mt: 1 }}>Histórico</Typography>{item.operations.map((operation) => <Stack key={operation._id} direction='row' sx={{ justifyContent: 'space-between' }}><Stack><Typography variant='body2'>{labels[operation.type]} · {new Date(operation.date).toLocaleDateString()}</Typography><Typography variant='body2'>{format.euro(operation.amount)}</Typography></Stack><Stack direction='row' spacing={0.5}><Button size='small' onClick={() => { setError(''); setEditAmount(String(operation.amount)); setEditDate(new Date(operation.date).toISOString().slice(0, 10)); setEditNotes(operation.notes ?? ''); setEditingOperation({ investment: item, operation }) }}>Editar</Button><Button size='small' color='error' onClick={() => { setError(''); setDeletingOperation({ investment: item, operation }) }}>Eliminar</Button></Stack></Stack>)}<Button onClick={() => { setError(''); setAmountError(''); setMovementError(''); setTransactionId(''); setAmount(''); setTarget(item) }}>Registrar operación</Button></Stack></CardContent></Card></Grid>)}</Grid>
      <Dialog open={Boolean(editingInvestment)} onClose={() => { if (!saving) setEditingInvestment(null) }}><DialogTitle>Editar inversión</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><TextField label='Nombre' value={editName} onChange={(e) => setEditName(e.target.value)} /><TextField select label='Tipo' value={editType} onChange={(e) => setEditType(e.target.value)}><MenuItem value='private_loan'>Préstamo privado</MenuItem><MenuItem value='deposit'>Depósito</MenuItem><MenuItem value='treasury_bill'>Letra del Tesoro</MenuItem><MenuItem value='fund'>Fondo / inversión a largo plazo</MenuItem><MenuItem value='other'>Otro</MenuItem></TextField>{error && <Alert severity='error'>{error}</Alert>}</Stack></DialogContent><DialogActions><Button disabled={saving} onClick={() => setEditingInvestment(null)}>Cancelar</Button><Button disabled={!editName.trim() || saving} onClick={saveInvestment}>Guardar</Button></DialogActions></Dialog>
      <Dialog open={Boolean(editingOperation)} onClose={() => { if (!saving) setEditingOperation(null) }}><DialogTitle>Editar operación</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><TextField label='Importe' type='number' value={editAmount} disabled={Boolean(editingOperation?.operation.transaction)} onChange={(e) => setEditAmount(e.target.value)} helperText={editingOperation?.operation.transaction ? 'El importe procede del movimiento bancario vinculado.' : 'Solo se pueden editar importes de rendimientos generados.'} /><TextField label='Fecha' type='date' value={editDate} disabled={Boolean(editingOperation?.operation.transaction)} onChange={(e) => setEditDate(e.target.value)} /><TextField label='Notas' value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />{error && <Alert severity='error'>{error}</Alert>}</Stack></DialogContent><DialogActions><Button disabled={saving} onClick={() => setEditingOperation(null)}>Cancelar</Button><Button disabled={!Number(editAmount) || Number(editAmount) <= 0 || saving} onClick={saveOperation}>Guardar</Button></DialogActions></Dialog>
      <Dialog open={Boolean(deletingInvestment || deletingOperation)} onClose={() => { if (!saving) { setDeletingInvestment(null); setDeletingOperation(null) } }}><DialogTitle>Confirmar eliminación</DialogTitle><DialogContent><Typography>{deletingInvestment ? `Se eliminará la inversión «${deletingInvestment.name}» y todo su histórico. Los movimientos bancarios vinculados no se modificarán.` : `Se eliminará la operación «${deletingOperation ? labels[deletingOperation.operation.type] : ''}». El movimiento bancario vinculado permanecerá intacto.`}</Typography>{error && <Alert severity='error' sx={{ mt: 1 }}>{error}</Alert>}</DialogContent><DialogActions><Button disabled={saving} onClick={() => { setDeletingInvestment(null); setDeletingOperation(null) }}>Cancelar</Button><Button color='error' disabled={saving} onClick={deletingInvestment ? removeInvestment : removeOperation}>Eliminar</Button></DialogActions></Dialog>
      <Dialog open={createOpen} onClose={() => { if (!saving) setCreateOpen(false) }}><DialogTitle>Nueva inversión</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><TextField label='Nombre' value={name} onChange={(e) => setName(e.target.value)} /><TextField select label='Tipo' value={type} onChange={(e) => setType(e.target.value)}><MenuItem value='private_loan'>Préstamo privado</MenuItem><MenuItem value='deposit'>Depósito</MenuItem><MenuItem value='treasury_bill'>Letra del Tesoro</MenuItem><MenuItem value='fund'>Fondo / inversión a largo plazo</MenuItem><MenuItem value='other'>Otro</MenuItem></TextField>{error && <Alert severity='error'>{error}</Alert>}</Stack></DialogContent><DialogActions><Button disabled={saving} onClick={() => setCreateOpen(false)}>Cancelar</Button><Button disabled={!name.trim() || saving} onClick={create}>Crear</Button></DialogActions></Dialog>
      <Dialog open={Boolean(target)} onClose={() => { if (!saving) setTarget(null) }}><DialogTitle>Registrar operación</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><Typography>{target?.name}</Typography><TextField select label='Operación' value={op} onChange={(e) => { setOp(e.target.value as Op); setTransactionId(''); setAmount(''); setAmountError(''); setMovementError('') }}>{Object.entries(labels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}</TextField>{matchingKey && <TextField inputRef={movementInputRef} select required label='Movimiento bancario' value={transactionId} error={Boolean(movementError)} helperText={movementError} onChange={(e) => { setTransactionId(e.target.value); setMovementError(''); setAmountError(''); const selected = matchingTransactions.find((item) => item._id === e.target.value); if (selected) setAmount(String(selected.amount)) }}><MenuItem value='' disabled>Selecciona un movimiento</MenuItem>{matchingTransactions.map((item) => <MenuItem key={item._id} value={item._id}>{new Date(item.date).toLocaleDateString()} · {format.euro(item.amount)} {item.note ?? ''}</MenuItem>)}</TextField>}<TextField inputRef={amountInputRef} label='Importe' type='number' value={amount} error={Boolean(amountError)} disabled={Boolean(transactionId)} onChange={(e) => { setAmount(e.target.value); setAmountError('') }} helperText={amountError || (transactionId ? 'El importe completo procede del movimiento bancario.' : 'Introduce el importe del rendimiento generado.')} />{error && <Alert severity='error'>{error}</Alert>}</Stack></DialogContent><DialogActions><Button disabled={saving} onClick={() => setTarget(null)}>Cancelar</Button><Button disabled={!Number(amount) || Number(amount) <= 0 || (op !== 'return_generated' && !transactionId) || saving} onClick={addOp}>Guardar</Button></DialogActions></Dialog>
    </>
  )
}
