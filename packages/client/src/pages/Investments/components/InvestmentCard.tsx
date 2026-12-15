import { Box, Button, Chip, Divider, IconButton, LinearProgress, Stack, Tooltip, Typography } from '@mui/material'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { MainCard } from 'components'
import { format } from 'utils'

import type { Investment, InvestmentOperation, InvestmentOperationType } from 'types'

type Props = {
  item: Investment
  labels: Record<InvestmentOperationType, string>
  typeLabels: Record<string, string>
  saving: boolean
  onEdit: (item: Investment) => void
  onDelete: (item: Investment) => void
  onEditOperation: (item: Investment, operation: InvestmentOperation) => void
  onDeleteOperation: (item: Investment, operation: InvestmentOperation) => void
  onAddOperation: (item: Investment) => void
  onComplete: (item: Investment) => void
}

const operationColors: Record<InvestmentOperationType, 'primary' | 'success' | 'info' | 'warning'> = {
  contribution: 'primary',
  capital_recovery: 'success',
  return_generated: 'info',
  return_collected: 'warning'
}

const InvestmentCard = ({
  item,
  labels,
  typeLabels,
  saving,
  onEdit,
  onDelete,
  onEditOperation,
  onDeleteOperation,
  onAddOperation,
  onComplete
}: Props) => {
  const recoveryProgress = item.contributed > 0
    ? Math.min((item.recovered / item.contributed) * 100, 100)
    : 0

  return (
    <MainCard contentSX={{ p: 2.25 }} sx={{ height: '100%' }}>
      <Stack spacing={2.25}>
        <Stack direction='row' spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant='h5' sx={{ overflowWrap: 'anywhere' }}>{item.name}</Typography>
            <Stack direction='row' spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap' }}>
              <Chip size='small' variant='outlined' color='primary' label={typeLabels[item.type] ?? item.type} />
              <Chip
                size='small'
                color={item.status === 'completed' ? 'default' : 'success'}
                label={item.status === 'completed' ? 'Finalizada' : 'Activa'}
              />
            </Stack>
          </Box>
          <Stack direction='row' spacing={0.25}>
            <Tooltip title='Editar inversión'>
              <span>
                <IconButton size='small' aria-label={`Editar inversión ${item.name}`} disabled={saving} onClick={() => onEdit(item)}>
                  <EditOutlined />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title='Eliminar inversión'>
              <span>
                <IconButton size='small' color='error' aria-label={`Eliminar inversión ${item.name}`} disabled={saving} onClick={() => onDelete(item)}>
                  <DeleteOutlined />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Stack>

        <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: 'action.hover' }}>
          <Typography variant='body2' color='text.secondary'>Capital pendiente</Typography>
          <Typography variant='h4' color='primary.main' sx={{ mt: 0.25, overflowWrap: 'anywhere' }}>
            {format.euro(item.outstanding)}
          </Typography>
          <Stack direction='row' spacing={1} sx={{ justifyContent: 'space-between', mt: 1.5, mb: 0.75 }}>
            <Typography variant='caption' color='text.secondary'>Capital recuperado</Typography>
            <Typography variant='caption' color='text.secondary' sx={{ textAlign: 'right' }}>
              {format.euro(item.recovered)} de {format.euro(item.contributed)}
            </Typography>
          </Stack>
          <LinearProgress variant='determinate' value={recoveryProgress} sx={{ height: 6, borderRadius: 3 }} />
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 2, rowGap: 1.5 }}>
          <Metric label='Capital aportado' value={format.euro(item.contributed)} />
          <Metric label='Capital recuperado' value={format.euro(item.recovered)} />
          <Metric label='Rendimiento generado' value={format.euro(item.returnGenerated)} />
          <Metric label='Rendimiento cobrado' value={format.euro(item.returnCollected)} />
        </Box>

        <Divider />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Typography variant='subtitle1'>Histórico de operaciones</Typography>
          <Stack direction='row' spacing={1} sx={{ justifyContent: 'flex-end' }}>
            {item.status === 'active' && item.outstanding === 0 && (
              <Button size='small' disabled={saving} onClick={() => onComplete(item)}>Finalizar</Button>
            )}
            {item.status === 'active' && (
              <Button size='small' startIcon={<PlusOutlined />} disabled={saving} onClick={() => onAddOperation(item)}>
                Registrar
              </Button>
            )}
          </Stack>
        </Stack>

        {item.operations.length === 0
          ? (
            <Typography variant='body2' color='text.secondary'>Todavía no hay operaciones registradas.</Typography>
            )
          : (
            <Stack spacing={1}>
              {item.operations.map((operation) => (
                <Box
                  key={operation._id}
                  sx={{
                    p: 1.25,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1.5
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between' }}
                  >
                    <Stack spacing={0.5} sx={{ minWidth: 0, flex: 1 }}>
                      <Stack direction='row' spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Chip size='small' variant='outlined' color={operationColors[operation.type]} label={labels[operation.type]} />
                        <Typography variant='caption' color='text.secondary'>
                          {new Date(operation.date).toLocaleDateString()}
                        </Typography>
                      </Stack>
                      {operation.notes && (
                        <Typography variant='caption' color='text.secondary' sx={{ overflowWrap: 'anywhere' }}>
                          {operation.notes}
                        </Typography>
                      )}
                    </Stack>
                    <Stack direction='row' spacing={0.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography variant='subtitle2' sx={{ whiteSpace: 'nowrap' }}>{format.euro(operation.amount)}</Typography>
                      {item.status === 'active' && (
                        <Stack direction='row' spacing={0}>
                          <Tooltip title='Editar operación'>
                            <span>
                              <IconButton size='small' aria-label={`Editar ${labels[operation.type]}`} disabled={saving} onClick={() => onEditOperation(item, operation)}>
                                <EditOutlined />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title='Eliminar operación'>
                            <span>
                              <IconButton size='small' color='error' aria-label={`Eliminar ${labels[operation.type]}`} disabled={saving} onClick={() => onDeleteOperation(item, operation)}>
                                <DeleteOutlined />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      )}
                    </Stack>
                  </Stack>
                </Box>
              ))}
            </Stack>
            )}
      </Stack>
    </MainCard>
  )
}

const Metric = ({ label, value }: { label: string; value: string }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography variant='caption' color='text.secondary'>{label}</Typography>
    <Typography variant='subtitle1' sx={{ overflowWrap: 'anywhere' }}>{value}</Typography>
  </Box>
)

export default InvestmentCard
