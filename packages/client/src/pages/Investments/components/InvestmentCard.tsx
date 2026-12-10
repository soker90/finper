import { Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { format } from 'utils'

type OperationType = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'
type Operation = { _id: string, type: OperationType, amount: number, date: number, notes: string | null, transaction: string | null }
type Investment = { _id: string, name: string, type: string, contributed: number, recovered: number, outstanding: number, returnGenerated: number, returnCollected: number, operations: Operation[] }

type Props = {
  item: Investment
  labels: Record<OperationType, string>
  saving: boolean
  onEdit: (item: Investment) => void
  onDelete: (item: Investment) => void
  onEditOperation: (item: Investment, operation: Operation) => void
  onDeleteOperation: (item: Investment, operation: Operation) => void
  onAddOperation: (item: Investment) => void
}

const dateInputValue = (date: number) => {
  const value = new Date(date)
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-')
}

export default function InvestmentCard ({ item, labels, saving, onEdit, onDelete, onEditOperation, onDeleteOperation, onAddOperation }: Props) {
  const totals = [
    ['Aportado', item.contributed],
    ['Recuperado', item.recovered],
    ['Pendiente', item.outstanding],
    ['Rendimiento generado', item.returnGenerated],
    ['Rendimiento cobrado', item.returnCollected]
  ] as const

  return (
    <Card>
      <CardContent>
        <Stack spacing={1}>
          <Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant='h6'>{item.name}</Typography>
            <Stack direction='row' spacing={1}>
              <Button size='small' disabled={saving} onClick={() => onEdit(item)}>Editar</Button>
              <Button size='small' color='error' disabled={saving} onClick={() => onDelete(item)}>Eliminar</Button>
            </Stack>
          </Stack>
          <Typography color='text.secondary'>{item.type}</Typography>
          {totals.map(([label, value]) => (
            <Stack key={label} direction='row' sx={{ justifyContent: 'space-between' }}>
              <Typography color='text.secondary'>{label}</Typography>
              <Typography>{format.euro(value)}</Typography>
            </Stack>
          ))}
          <Typography variant='subtitle2' sx={{ mt: 1 }}>Histórico</Typography>
          {item.operations.map((operation) => (
            <Stack key={operation._id} direction='row' sx={{ justifyContent: 'space-between' }}>
              <Stack>
                <Typography variant='body2'>{labels[operation.type]} · {new Date(operation.date).toLocaleDateString()}</Typography>
                <Typography variant='body2'>{format.euro(operation.amount)}</Typography>
              </Stack>
              <Stack direction='row' spacing={0.5}>
                <Button size='small' disabled={saving} onClick={() => onEditOperation(item, operation)}>Editar</Button>
                <Button size='small' color='error' disabled={saving} onClick={() => onDeleteOperation(item, operation)}>Eliminar</Button>
              </Stack>
            </Stack>
          ))}
          <Button disabled={saving} onClick={() => onAddOperation(item)}>Registrar operación</Button>
        </Stack>
      </CardContent>
    </Card>
  )
}
