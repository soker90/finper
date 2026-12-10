import { useState } from 'react'
import useSWR from 'swr'
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { PlusOutlined } from '@ant-design/icons'
import { HeaderButtons, LoadingList } from 'components'
import { INVESTMENTS } from 'constants/api-paths'
import { addInvestment, addInvestmentOperation, saveInvestmentSettings } from 'services/apiService'
import { format } from 'utils'
import { useCategories } from 'hooks/useCategories'
type Op = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'
type Investment = { _id: string, name: string, type: string, contributed: number, recovered: number, outstanding: number, returnGenerated: number, returnCollected: number, operations: Array<{ _id: string, type: Op, amount: number, date: number, notes: string | null }> }
const labels: Record<Op, string> = { contribution: 'Aportación', capital_recovery: 'Recuperación de capital', return_generated: 'Rendimiento generado', return_collected: 'Rendimiento cobrado' }
export default function Investments () {
  const { data = [], isLoading, mutate } = useSWR<Investment[]>(INVESTMENTS)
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
  const finish = async (result: { error?: string, data?: unknown }) => { setSaving(false); if (result.error) setError(result.error); else { setError(''); setCreateOpen(false); setTarget(null); await mutate() } }
  const create = async () => { setSaving(true); await finish(await addInvestment({ name, type, startDate: Date.now() })) }
  const addOp = async () => { if (!target) return; setSaving(true); await finish(await addInvestmentOperation(target._id, { type: op, amount: Number(amount), date: Date.now(), transactionId: transactionId || undefined })) }
  const saveSettings = async (categoryId: string) => { const result = await saveInvestmentSettings(categoryId); setSettingsError(result.error ?? ''); if (!result.error) await mutateSettings() }
  if (isLoading) return <LoadingList />
  const totals = data.reduce((a, i) => ({ contributed: a.contributed + i.contributed, recovered: a.recovered + i.recovered, outstanding: a.outstanding + i.outstanding, generated: a.generated + i.returnGenerated, collected: a.collected + i.returnCollected }), { contributed: 0, recovered: 0, outstanding: 0, generated: 0, collected: 0 })
  const summary = [['Capital aportado', totals.contributed], ['Capital recuperado', totals.recovered], ['Capital pendiente', totals.outstanding], ['Rendimiento generado', totals.generated], ['Rendimiento cobrado', totals.collected]] as const
  return (
    <>
      <HeaderButtons buttons={[{ Icon: PlusOutlined, title: 'Nueva inversión', onClick: () => { setError(''); setCreateOpen(true) } }]} desktopSx={{ marginTop: -7 }} />
      <Card sx={{ mb: 2 }}><CardContent><Typography variant='subtitle1'>Categoría no computable</Typography><Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>Se utilizará para identificar aportaciones y recuperaciones en los movimientos bancarios.</Typography><TextField select fullWidth size='small' label='Categoría' value={settings?.categoryId ?? ''} onChange={(e) => saveSettings(e.target.value)}><MenuItem value='' disabled>Selecciona una categoría</MenuItem>{categories.filter((category) => category.type === 'not_computable').map((category) => <MenuItem key={category._id} value={category._id}>{category.name}</MenuItem>)}</TextField>{settingsError && <Alert severity='error' sx={{ mt: 1 }}>{settingsError}</Alert>}</CardContent></Card>
      <Grid container spacing={2} sx={{ mb: 2 }}>{summary.map(([label, value]) => <Grid key={label} size={{ xs: 12, sm: 6, md: 4 }}><Card><CardContent><Typography color='text.secondary'>{label}</Typography><Typography variant='h5'>{format.euro(value)}</Typography></CardContent></Card></Grid>)}</Grid>
      <Grid container spacing={2}>{data.map((item) => <Grid key={item._id} size={{ xs: 12, md: 6 }}><Card><CardContent><Stack spacing={1}><Typography variant='h6'>{item.name}</Typography><Typography color='text.secondary'>{item.type}</Typography>{[['Aportado', item.contributed], ['Recuperado', item.recovered], ['Pendiente', item.outstanding], ['Rendimiento generado', item.returnGenerated], ['Rendimiento cobrado', item.returnCollected]].map(([label, value]) => <Stack key={label} direction='row' sx={{ justifyContent: 'space-between' }}><Typography color='text.secondary'>{label}</Typography><Typography>{format.euro(value as number)}</Typography></Stack>)}<Typography variant='subtitle2' sx={{ mt: 1 }}>Histórico</Typography>{item.operations.map((operation) => <Stack key={operation._id} direction='row' sx={{ justifyContent: 'space-between' }}><Typography variant='body2'>{labels[operation.type]} · {new Date(operation.date).toLocaleDateString()}</Typography><Typography variant='body2'>{format.euro(operation.amount)}</Typography></Stack>)}<Button onClick={() => { setError(''); setTransactionId(''); setAmount(''); setTarget(item) }}>Registrar operación</Button></Stack></CardContent></Card></Grid>)}</Grid>
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)}><DialogTitle>Nueva inversión</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><TextField label='Nombre' value={name} onChange={(e) => setName(e.target.value)} /><TextField select label='Tipo' value={type} onChange={(e) => setType(e.target.value)}><MenuItem value='private_loan'>Préstamo privado</MenuItem><MenuItem value='deposit'>Depósito</MenuItem><MenuItem value='treasury_bill'>Letra del Tesoro</MenuItem><MenuItem value='fund'>Fondo / inversión a largo plazo</MenuItem><MenuItem value='other'>Otro</MenuItem></TextField>{error && <Alert severity='error'>{error}</Alert>}</Stack></DialogContent><DialogActions><Button onClick={() => setCreateOpen(false)}>Cancelar</Button><Button disabled={!name.trim() || saving} onClick={create}>Crear</Button></DialogActions></Dialog>
      <Dialog open={Boolean(target)} onClose={() => setTarget(null)}><DialogTitle>Registrar operación</DialogTitle><DialogContent><Stack spacing={2} sx={{ pt: 1 }}><Typography>{target?.name}</Typography><TextField select label='Operación' value={op} onChange={(e) => { setOp(e.target.value as Op); setTransactionId(''); setAmount('') }}>{Object.entries(labels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}</TextField>{matchingKey && <TextField select required label='Movimiento bancario' value={transactionId} onChange={(e) => { setTransactionId(e.target.value); const selected = matchingTransactions.find((item) => item._id === e.target.value); if (selected) setAmount(String(selected.amount)) }}><MenuItem value='' disabled>Selecciona un movimiento</MenuItem>{matchingTransactions.map((item) => <MenuItem key={item._id} value={item._id}>{new Date(item.date).toLocaleDateString()} · {format.euro(item.amount)} {item.note ?? ''}</MenuItem>)}</TextField>}<TextField label='Importe' type='number' value={amount} onChange={(e) => setAmount(e.target.value)} />{error && <Alert severity='error'>{error}</Alert>}</Stack></DialogContent><DialogActions><Button onClick={() => setTarget(null)}>Cancelar</Button><Button disabled={!Number(amount) || Number(amount) <= 0 || (op !== 'return_generated' && !transactionId) || saving} onClick={addOp}>Guardar</Button></DialogActions></Dialog>
    </>
  )
}
