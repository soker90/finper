import { useRef, useState } from 'react'
import useSWR from 'swr'
import { Alert, Box, Button, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { PlusOutlined } from '@ant-design/icons'
import { HeaderButtons, LoadingList, MainCard } from 'components'
import { INVESTMENTS } from 'constants/api-paths'
import { addInvestment, addInvestmentOperation, saveInvestmentSettings, clearInvestmentSettings, editInvestmentApi, deleteInvestmentApi, editInvestmentOperation, deleteInvestmentOperation } from 'services/apiService'
import { useCategories } from 'hooks/useCategories'
import { InvestmentCard, InvestmentsSummary } from './components'
import InvestmentDialogs from './components/InvestmentDialogs'
type Op = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'
type Investment = { _id: string, name: string, type: string, status: 'active' | 'completed', contributed: number, recovered: number, outstanding: number, returnGenerated: number, returnCollected: number, operations: Array<{ _id: string, type: Op, amount: number, date: number, notes: string | null, transaction: string | null }> }
const labels: Record<Op, string> = { contribution: 'Aportación', capital_recovery: 'Recuperación de capital', return_generated: 'Rendimiento generado', return_collected: 'Rendimiento cobrado' }
const typeLabels: Record<string, string> = { private_loan: 'Préstamo privado', deposit: 'Depósito', treasury_bill: 'Letra del Tesoro', fund: 'Fondo / inversión a largo plazo', other: 'Otro' }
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
  const { data: matchingTransactions = [], error: matchingError, isLoading: matchingLoading, mutate: retryMatching } = useSWR<Array<{ _id: string, date: number, amount: number, note: string | null }>>(matchingKey)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [settingsError, setSettingsError] = useState('')
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null)
  const [editingOperation, setEditingOperation] = useState<{ investment: Investment, operation: Investment['operations'][number] } | null>(null)
  const [deletingInvestment, setDeletingInvestment] = useState<Investment | null>(null)
  const [deletingOperation, setDeletingOperation] = useState<{ investment: Investment, operation: Investment['operations'][number] } | null>(null)
  const [completingInvestment, setCompletingInvestment] = useState<Investment | null>(null)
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
      if (result.error.toLowerCase().includes('recuperación') || result.error.toLowerCase().includes('importe') || result.error.toLowerCase().includes('saldo disponible')) {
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
    const result = await addInvestment({ name, type, startDate: Date.now() })
    await finish(result)
  }

  const addOp = async () => {
    if (!target) return
    setSaving(true)
    const result = await addInvestmentOperation(target._id, { type: op, amount: Number(amount), date: Date.now(), transactionId: transactionId || undefined })
    await finish(result)
  }

  const clearSettings = async () => {
    const result = await clearInvestmentSettings()
    setSettingsError(result.error ?? '')
    if (!result.error) await mutateSettings()
  }

  const saveSettings = async (categoryId: string) => {
    const result = await saveInvestmentSettings(categoryId)
    setSettingsError(result.error ?? '')
    if (!result.error) await mutateSettings()
  }

  const saveInvestment = async () => {
    if (!editingInvestment) return
    setSaving(true)
    const result = await editInvestmentApi(editingInvestment._id, { name: editName, type: editType }).finally(() => setSaving(false))
    if (result.error) setError(result.error)
    else { setEditingInvestment(null); await mutate() }
  }

  const saveOperation = async () => {
    if (!editingOperation) return
    setSaving(true)
    const result = await editInvestmentOperation(editingOperation.investment._id, editingOperation.operation._id, { amount: Number(editAmount), date: editDate !== [new Date(editingOperation.operation.date).getFullYear(), String(new Date(editingOperation.operation.date).getMonth() + 1).padStart(2, '0'), String(new Date(editingOperation.operation.date).getDate()).padStart(2, '0')].join('-') ? new Date(editDate).getTime() : undefined, notes: editNotes }).finally(() => setSaving(false))
    if (result.error) setError(result.error)
    else { setEditingOperation(null); await mutate() }
  }

  const removeInvestment = async () => {
    if (!deletingInvestment) return
    setSaving(true)
    const result = await deleteInvestmentApi(deletingInvestment._id).finally(() => setSaving(false))
    if (result.error) setError(result.error)
    else { setDeletingInvestment(null); await mutate() }
  }

  const completeInvestment = async () => {
    if (!completingInvestment) return
    setSaving(true)
    const result = await editInvestmentApi(completingInvestment._id, { status: 'completed' }).finally(() => setSaving(false))
    if (result.error) setError(result.error)
    else { setCompletingInvestment(null); await mutate() }
  }

  const removeOperation = async () => {
    if (!deletingOperation) return
    setSaving(true)
    const result = await deleteInvestmentOperation(deletingOperation.investment._id, deletingOperation.operation._id).finally(() => setSaving(false))
    if (result.error) setError(result.error)
    else { setDeletingOperation(null); await mutate() }
  }
  if (isLoading) return <LoadingList />
  if (loadError) return <Alert severity='error' action={<Button onClick={() => mutate()}>Reintentar</Button>}>No se pudieron cargar las inversiones.</Alert>
  const totals = data.reduce((a, i) => ({ contributed: a.contributed + i.contributed, recovered: a.recovered + i.recovered, outstanding: a.outstanding + i.outstanding, generated: a.generated + i.returnGenerated, collected: a.collected + i.returnCollected }), { contributed: 0, recovered: 0, outstanding: 0, generated: 0, collected: 0 })
  return (
    <>
      <HeaderButtons buttons={[{ Icon: PlusOutlined, title: 'Nueva inversión', onClick: () => { if (!saving) { setError(''); setCreateOpen(true) } } }]} desktopSx={{ marginTop: -7 }} />
      <MainCard title='Categoría de movimientos' contentSX={{ p: 2.25 }} sx={{ mb: 2 }}>
        <Stack spacing={1}>
          <Typography variant='body2' color='text.secondary'>Selecciona la categoría no computable que identifica las aportaciones y recuperaciones en tus movimientos bancarios.</Typography>
          <TextField select fullWidth size='small' label='Categoría no computable' disabled={saving} value={settings?.categoryId ?? ''} onChange={(e) => saveSettings(e.target.value)}>
            <MenuItem value='' disabled>Selecciona una categoría</MenuItem>
            {categories.filter((category) => category.type === 'not_computable' && category.parent).map((category) => <MenuItem key={category._id} value={category._id}>{category.name}</MenuItem>)}
          </TextField>
          {settings?.categoryId && <Button size='small' color='inherit' sx={{ alignSelf: 'flex-start' }} disabled={saving} onClick={clearSettings}>Quitar configuración</Button>}
          {settingsError && <Alert severity='error'>{settingsError}</Alert>}
        </Stack>
      </MainCard>
      {data.length > 0 && <InvestmentsSummary totals={totals} />}
      {data.length === 0
        ? (
          <MainCard contentSX={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
              <Box sx={{ width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'action.hover', color: 'primary.main' }}>
                <PlusOutlined style={{ fontSize: 22 }} />
              </Box>
              <Typography variant='h5'>Todavía no tienes inversiones</Typography>
              <Typography variant='body2' color='text.secondary' sx={{ maxWidth: 420 }}>
                Registra una inversión para llevar el seguimiento del capital aportado, las recuperaciones y los rendimientos.
              </Typography>
              <Button variant='contained' startIcon={<PlusOutlined />} onClick={() => { setError(''); setCreateOpen(true) }}>
                Crear inversión
              </Button>
            </Stack>
          </MainCard>
          )
        : (
          <Grid container spacing={2}>
            {data.map((item) => (
              <Grid key={item._id} size={{ xs: 12, md: 6 }}>
                <InvestmentCard
                  item={item}
                  labels={labels}
                  typeLabels={typeLabels}
                  saving={saving}
                  onEdit={(investment) => {
                    setError('')
                    setEditName(investment.name)
                    setEditType(investment.type)
                    setEditingInvestment(investment)
                  }}
                  onDelete={(investment) => {
                    setError('')
                    setDeletingInvestment(investment)
                  }}
                  onEditOperation={(investment, operation) => {
                    setError('')
                    setEditAmount(String(operation.amount))
                    setEditDate([new Date(operation.date).getFullYear(), String(new Date(operation.date).getMonth() + 1).padStart(2, '0'), String(new Date(operation.date).getDate())].join('-'))
                    setEditNotes(operation.notes ?? '')
                    setEditingOperation({ investment, operation })
                  }}
                  onDeleteOperation={(investment, operation) => {
                    setError('')
                    setDeletingOperation({ investment, operation })
                  }}
                  onComplete={(investment) => { setError(''); setCompletingInvestment(investment) }}
                  onAddOperation={(investment) => {
                    setError('')
                    setAmountError('')
                    setMovementError('')
                    setTransactionId('')
                    setAmount('')
                    setTarget(investment)
                  }}
                />
              </Grid>
            ))}
          </Grid>
          )}
      <InvestmentDialogs
        labels={labels}
        saving={saving}
        error={error}
        setError={setError}
        createOpen={createOpen}
        setCreateOpen={setCreateOpen}
        name={name}
        setName={setName}
        type={type}
        setType={setType}
        create={create}
        target={target}
        setTarget={setTarget}
        op={op}
        setOp={setOp}
        amount={amount}
        setAmount={setAmount}
        transactionId={transactionId}
        setTransactionId={setTransactionId}
        matchingKey={matchingKey}
        matchingTransactions={matchingTransactions}
        matchingError={matchingError}
        matchingLoading={matchingLoading}
        retryMatching={retryMatching}
        amountError={amountError}
        setAmountError={setAmountError}
        movementError={movementError}
        setMovementError={setMovementError}
        amountInputRef={amountInputRef}
        movementInputRef={movementInputRef}
        addOp={addOp}
        editingInvestment={editingInvestment}
        setEditingInvestment={setEditingInvestment}
        editName={editName}
        setEditName={setEditName}
        editType={editType}
        setEditType={setEditType}
        saveInvestment={saveInvestment}
        editingOperation={editingOperation}
        setEditingOperation={setEditingOperation}
        editAmount={editAmount}
        setEditAmount={setEditAmount}
        editDate={editDate}
        setEditDate={setEditDate}
        editNotes={editNotes}
        setEditNotes={setEditNotes}
        saveOperation={saveOperation}
        deletingInvestment={deletingInvestment}
        setDeletingInvestment={setDeletingInvestment}
        deletingOperation={deletingOperation}
        setDeletingOperation={setDeletingOperation}
        removeInvestment={removeInvestment}
        removeOperation={removeOperation}
        completingInvestment={completingInvestment}
        setCompletingInvestment={setCompletingInvestment}
        completeInvestment={completeInvestment}
      />
    </>
  )
}
