import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from '@mui/material'
import { investmentTypes } from '../../constants'
import type { InvestmentType } from 'types'

type InvestmentFieldsProps = { name: string; setName: (name: string) => void; type: InvestmentType; setType: (type: InvestmentType) => void }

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

type EditInvestmentProps = {
  open: boolean
  onClose: () => void
  saving: boolean
  error: string
  onSave: () => void
  editName: string
  setEditName: (name: string) => void
  editType: InvestmentType
  setEditType: (type: InvestmentType) => void
}

export const EditInvestmentDialog = ({
  open,
  onClose,
  saving,
  error,
  onSave,
  editName,
  setEditName,
  editType,
  setEditType
}: EditInvestmentProps) => (
  <Dialog fullWidth maxWidth='sm' open={open} onClose={() => { if (!saving) onClose() }}>
    <DialogTitle>Editar inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <InvestmentFields name={editName} setName={setEditName} type={editType} setType={setEditType} />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={onClose}>Cancelar</Button>
      <Button disabled={!editName.trim() || saving} onClick={onSave}>Guardar</Button>
    </DialogActions>
  </Dialog>
)

type CreateInvestmentProps = InvestmentFieldsProps & {
  open: boolean
  onClose: () => void
  saving: boolean
  error: string
  onCreate: () => void
}

export const CreateInvestmentDialog = ({
  open,
  onClose,
  saving,
  name,
  setName,
  type,
  setType,
  error,
  onCreate
}: CreateInvestmentProps) => (
  <Dialog fullWidth maxWidth='sm' open={open} onClose={() => { if (!saving) onClose() }}>
    <DialogTitle>Nueva inversión</DialogTitle>
    <DialogContent>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <InvestmentFields name={name} setName={setName} type={type} setType={setType} />
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button disabled={saving} onClick={onClose}>Cancelar</Button>
      <Button disabled={!name.trim() || saving} onClick={onCreate}>Crear</Button>
    </DialogActions>
  </Dialog>
)
