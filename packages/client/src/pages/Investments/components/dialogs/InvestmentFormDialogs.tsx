import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from '@mui/material'
import { investmentTypes } from '../../constants'
import type { InvestmentDialogsProps } from './types'
import type { InvestmentType } from 'types'

type InvestmentFieldsProps = Pick<InvestmentDialogsProps, 'name' | 'setName' | 'type' | 'setType'>

const InvestmentFields = ({ name, setName, type, setType }: InvestmentFieldsProps) => (
  <>
    <TextField label='Nombre' value={name} onChange={(event) => setName(event.target.value)} />
    <TextField select label='Tipo' value={type} onChange={(event) => setType(event.target.value as InvestmentType)}>
      {investmentTypes.map(([value, label]) => (
        <MenuItem key={value} value={value}>{label}</MenuItem>
      ))}
    </TextField>
  </>
)

type EditInvestmentProps = Pick<InvestmentDialogsProps,
  'editingInvestment' | 'setEditingInvestment' | 'saving' | 'error' | 'saveInvestment' |
  'editName' | 'setEditName' | 'editType' | 'setEditType'
>

export const EditInvestmentDialog = ({
  editingInvestment,
  setEditingInvestment,
  saving,
  error,
  saveInvestment,
  editName,
  setEditName,
  editType,
  setEditType
}: EditInvestmentProps) => (
  <Dialog fullWidth maxWidth='sm' open={Boolean(editingInvestment)} onClose={() => { if (!saving) setEditingInvestment(null) }}>
    <DialogTitle>Editar inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <InvestmentFields name={editName} setName={setEditName} type={editType} setType={setEditType} />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setEditingInvestment(null)}>Cancelar</Button>
      <Button disabled={!editName.trim() || saving} onClick={saveInvestment}>Guardar</Button>
    </DialogActions>
  </Dialog>
)

type CreateInvestmentProps = Pick<InvestmentDialogsProps,
  'createOpen' | 'setCreateOpen' | 'saving' | 'name' | 'setName' | 'type' | 'setType' | 'error' | 'create'
>

export const CreateInvestmentDialog = ({
  createOpen,
  setCreateOpen,
  saving,
  name,
  setName,
  type,
  setType,
  error,
  create
}: CreateInvestmentProps) => (
  <Dialog fullWidth maxWidth='sm' open={createOpen} onClose={() => { if (!saving) setCreateOpen(false) }}>
    <DialogTitle>Nueva inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <InvestmentFields name={name} setName={setName} type={type} setType={setType} />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={() => setCreateOpen(false)}>Cancelar</Button>
      <Button disabled={!name.trim() || saving} onClick={create}>Crear</Button>
    </DialogActions>
  </Dialog>
)
