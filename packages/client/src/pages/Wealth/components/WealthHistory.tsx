import { useState } from 'react'
import { Alert, Button, Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { MainCard } from 'components'
import { format } from 'utils'
import type { WealthSnapshot } from '../wealth.types'
import { formatCurrency, formatSnapshotDate } from '../wealth.utils'

interface WealthHistoryProps {
  snapshots: WealthSnapshot[]
  loading: boolean
  error?: Error
  onRetry: () => void
}

const WealthHistory = ({ snapshots, loading, error, onRetry }: WealthHistoryProps) => {
  const [expanded, setExpanded] = useState(false)

  const renderHistory = () => {
    if (!expanded) return null

    if (error) {
      return <Alert severity='error' action={<Button size='small' onClick={onRetry}>Reintentar</Button>}>No se ha podido cargar el histórico.</Alert>
    }

    if (loading) {
      return <Stack sx={{ p: 3 }}><Typography color='text.secondary'>Cargando histórico…</Typography></Stack>
    }

    return (
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Periodo</TableCell>
            <TableCell>Fecha de captura</TableCell>
            <TableCell align='right'>Patrimonio neto</TableCell>
            <TableCell align='right'>Activos conocidos</TableCell>
            <TableCell align='right'>Pasivos</TableCell>
            <TableCell>Estado</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {[...snapshots].sort((first, second) => second.capturedAt - first.capturedAt).map(snapshot => (
            <TableRow key={snapshot.id}>
              <TableCell>{snapshot.periodKey}</TableCell>
              <TableCell>{formatSnapshotDate(snapshot.capturedAt)}</TableCell>
              <TableCell align='right'>{formatCurrency(snapshot.netWorth, format.euro)}</TableCell>
              <TableCell align='right'>{format.euro(snapshot.totalAssets)}</TableCell>
              <TableCell align='right'>{format.euro(snapshot.totalLiabilities)}</TableCell>
              <TableCell>
                <Chip size='small' label={snapshot.valuationComplete ? 'Completa' : 'Parcial'} color={snapshot.valuationComplete ? 'success' : 'warning'} variant='outlined' />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  return (
    <MainCard title='Histórico de capturas' contentSX={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-between' }} spacing={2}>
        <Typography variant='body2' color='text.secondary'>{error ? 'Histórico no disponible' : `${snapshots.length} capturas disponibles`}</Typography>
        <Button size='small' onClick={() => setExpanded(value => !value)}>{expanded ? 'Ocultar histórico' : 'Consultar histórico'}</Button>
      </Stack>
      {renderHistory()}
    </MainCard>
  )
}

export default WealthHistory
