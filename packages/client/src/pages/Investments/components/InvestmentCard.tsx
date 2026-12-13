import { Box, Button, Chip, Divider, IconButton, LinearProgress, Stack, Tooltip, Typography } from '@mui/material'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { MainCard } from 'components'
import { format } from 'utils'
import { hoverCardSx } from '../../Dashboard/components/shared'

type OperationType = 'contribution' | 'capital_recovery' | 'return_generated' | 'return_collected'
type Operation = { _id: string, type: OperationType, amount: number, date: number, notes: string | null, transaction: string | null }
type Investment = { _id: string, name: string, type: string, status: 'active' | 'completed', contributed: number, recovered: number, outstanding: number, returnGenerated: number, returnCollected: number, operations: Operation[] }

type Props = {
  item: Investment
  labels: Record<OperationType, string>
  typeLabels: Record<string, string>
  saving: boolean
  onEdit: (item: Investment) => void
  onDelete: (item: Investment) => void
  onEditOperation: (item: Investment, operation: Operation) => void
  onDeleteOperation: (item: Investment, operation: Operation) => void
  onAddOperation: (item: Investment) => void
  onComplete: (item: Investment) => void
}

const operationColors: Record<OperationType, 'primary' | 'success' | 'info' | 'warning'> = {
  contribution: 'primary',
  capital_recovery: 'success',
  return_generated: 'info',
  return_collected: 'warning'
}

const InvestmentCard = ({ item, labels, typeLabels, saving, onEdit, onDelete, onEditOperation, onDeleteOperation, onAddOperation, onComplete }: Props) => {
  const recoveryProgress = item.contributed > 0 ? Math.min((item.recovered / item.contributed) * 100, 100) : 0

  return (
    <MainCard contentSX={{ p: 2.25 }} sx={hoverCardSx}>
      <Stack spacing={2}>
        <Stack direction='row' spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant='h5' sx={{ overflowWrap: 'anywhere' }}>{item.name}</Typography>
            <Stack direction='row' spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap' }}><Chip size='small' variant='outlined' color='primary' label={typeLabels[item.type] ?? item.type} /><Chip size='small' color={item.status === 'completed' ? 'default' : 'success'} label={item.status === 'completed' ? 'Finalizada' : 'Activa'} /></Stack>
          </Box>
          <Stack direction='row' spacing={0.25}>
            <Tooltip title='Editar inversión'><span><IconButton size='small' aria-label={`Editar inversión ${item.name}`} disabled={saving} onClick={() => onEdit(item)}><EditOutlined /></IconButton></span></Tooltip>
            <Tooltip title='Eliminar inversión'><span><IconButton size='small' color='error' aria-label={`Eliminar inversión ${item.name}`} disabled={saving} onClick={() => onDelete(item)}><DeleteOutlined /></IconButton></span></Tooltip>
          </Stack>
        </Stack>

        <Box sx={{ p: 1.75, borderRadius: 1.5, bgcolor: 'action.hover' }}>
          <Typography variant='body2' color='text.secondary'>Capital pendiente</Typography>
          <Typography variant='h4' color='primary.main' sx={{ mt: 0.25 }}>{format.euro(item.outstanding)}</Typography>
          <Stack direction='row' spacing={1} sx={{ justifyContent: 'space-between', mt: 1.5, mb: 0.75 }}>
            <Typography variant='caption' color='text.secondary'>Capital recuperado</Typography>
            <Typography variant='caption' color='text.secondary'>{format.euro(item.recovered)} de {format.euro(item.contributed)}</Typography>
          </Stack>
          <LinearProgress variant='determinate' value={recoveryProgress} sx={{ height: 6, borderRadius: 3 }} />
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 2, rowGap: 1.5 }}>
          <Box><Typography variant='caption' color='text.secondary'>Capital aportado</Typography><Typography variant='subtitle1'>{format.euro(item.contributed)}</Typography></Box>
          <Box><Typography variant='caption' color='text.secondary'>Capital recuperado</Typography><Typography variant='subtitle1'>{format.euro(item.recovered)}</Typography></Box>
          <Box><Typography variant='caption' color='text.secondary'>Rendimiento generado</Typography><Typography variant='subtitle1'>{format.euro(item.returnGenerated)}</Typography></Box>
          <Box><Typography variant='caption' color='text.secondary'>Rendimiento cobrado</Typography><Typography variant='subtitle1'>{format.euro(item.returnCollected)}</Typography></Box>
        </Box>

        <Divider />
        <Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant='subtitle2'>Histórico de operaciones</Typography>
          {item.status === 'active' && item.outstanding === 0 && <Button size='small' disabled={saving} onClick={() => onComplete(item)}>Finalizar</Button>}{item.status === 'active' && <Button size='small' startIcon={<PlusOutlined />} disabled={saving} onClick={() => onAddOperation(item)}>Registrar</Button>}
        </Stack>

        {item.operations.length === 0
          ? (
            <Typography variant='body2' color='text.secondary'>Todavía no hay operaciones registradas.</Typography>
            )
          : (
            <Stack divider={<Divider flexItem />} spacing={1.25}>
              {item.operations.map((operation) => (
                <Stack key={operation._id} direction='row' spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Stack spacing={0.25} sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction='row' spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip size='small' variant='outlined' color={operationColors[operation.type]} label={labels[operation.type]} />
                      <Typography variant='caption' color='text.secondary'>{new Date(operation.date).toLocaleDateString()}</Typography>
                    </Stack>
                    {operation.notes && <Typography variant='caption' color='text.secondary' sx={{ overflowWrap: 'anywhere' }}>{operation.notes}</Typography>}
                  </Stack>
                  <Stack spacing={0.25} sx={{ alignItems: 'flex-end' }}>
                    <Typography variant='body2' sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{format.euro(operation.amount)}</Typography>
                    <Stack direction='row' spacing={0}>
                      {item.status === 'active' && <Tooltip title='Editar operación'><span><IconButton size='small' aria-label={`Editar ${labels[operation.type]}`} disabled={saving} onClick={() => onEditOperation(item, operation)}><EditOutlined /></IconButton></span></Tooltip>}
                      {item.status === 'active' && <Tooltip title='Eliminar operación'><span><IconButton size='small' color='error' aria-label={`Eliminar ${labels[operation.type]}`} disabled={saving} onClick={() => onDeleteOperation(item, operation)}><DeleteOutlined /></IconButton></span></Tooltip>}
                    </Stack>
                  </Stack>
                </Stack>
              ))}
            </Stack>
            )}
      </Stack>
    </MainCard>
  )
}

export default InvestmentCard
