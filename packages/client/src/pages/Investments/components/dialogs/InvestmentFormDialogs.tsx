import { Button, Grid, MenuItem, TextField } from '@mui/material'
import { ModalGrid } from 'components'
import { investmentTypes } from '../../constants'
import type { InvestmentType } from 'types'

type InvestmentFieldsProps = {
  name: string
  setName: (name: string) => void
  type: InvestmentType
  setType: (type: InvestmentType) => void
}

const InvestmentFields = ({ name, setName, type, setType }: InvestmentFieldsProps) => (
  <>
    <Grid size={12}>
      <TextField
        fullWidth
        size='small'
        label='Nombre'
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
    </Grid>
    <Grid size={12}>
      <TextField
        fullWidth
        size='small'
        select
        label='Tipo'
        value={type}
        onChange={(event) => setType(event.target.value as InvestmentType)}
      >
        {investmentTypes.map(([value, label]) => (
          <MenuItem key={value} value={value}>{label}</MenuItem>
        ))}
      </TextField>
    </Grid>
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
  <ModalGrid
    show={open}
    onClose={onClose}
    title='Editar inversión'
    action={onSave}
    actions={[
      { value: 'Cancelar', onClick: onClose, disabled: saving },
      { value: 'Guardar', type: 'submit', variant: 'contained', disabled: !editName.trim() || saving }
    ]}
  >
    <InvestmentFields name={editName} setName={setEditName} type={editType} setType={setEditType} />
    {error && <Grid size={12}><TextField fullWidth size='small' error value={error} multiline /></Grid>}
  </ModalGrid>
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
  <ModalGrid
    show={open}
    onClose={onClose}
    title='Nueva inversión'
    action={onCreate}
    actions={[
      { value: 'Cancelar', onClick: onClose, disabled: saving },
      { value: 'Crear', type: 'submit', variant: 'contained', disabled: !name.trim() || saving }
    ]}
  >
    <InvestmentFields name={name} setName={setName} type={type} setType={setType} />
    {error && <Grid size={12}><TextField fullWidth size='small' error value={error} multiline /></Grid>}
  </ModalGrid>
)
