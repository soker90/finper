import { ArrowLeftOutlined, DeleteOutlined, EditOutlined, EuroCircleOutlined, PercentageOutlined } from '@ant-design/icons'
import { Box, Button, IconButton, Stack, Typography } from '@mui/material'

import { BankIcon } from 'components/icons'
import { useAccounts } from 'hooks'
import { Loan } from 'types'

interface Props {
  loan: Loan
  onBack: () => void
  onAmortize: () => void
  onAddEvent: () => void
  onEdit: () => void
  onDelete: () => void
}

const LoanDetailHeader = ({ loan, onBack, onAmortize, onAddEvent, onEdit, onDelete }: Props) => {
  const { accounts } = useAccounts()
  const linkedAccount = accounts.find(account => account._id === loan.account)

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{
        justifyContent: 'space-between',
        alignItems: { xs: 'stretch', sm: 'center' },
        flexWrap: 'wrap',
        mt: -5
      }}
    >
      <Stack direction='row' spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
        <IconButton onClick={onBack} color='inherit' aria-label='Volver a préstamos'>
          <ArrowLeftOutlined />
        </IconButton>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction='row' spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Typography
              variant='h3'
              sx={{ fontSize: { xs: '1.5rem', sm: '2rem' }, overflowWrap: 'anywhere' }}
            >
              {loan.name}
            </Typography>
            <BankIcon name={linkedAccount?.bank ?? ''} width={28} height={28} />
          </Stack>
          {linkedAccount && (
            <Typography variant='caption' color='textSecondary'>
              {linkedAccount.name}
              {linkedAccount.bank ? ` · ${linkedAccount.bank}` : ''}
            </Typography>
          )}
        </Box>
      </Stack>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        useFlexGap
        sx={{
          flexWrap: 'wrap',
          width: { xs: '100%', sm: 'auto' },
          '& > button': {
            width: { xs: '100%', sm: 'auto' },
            whiteSpace: 'nowrap'
          }
        }}
      >
        <Button size='small' variant='outlined' startIcon={<EuroCircleOutlined />} onClick={onAmortize}>
          Amortización extra
        </Button>
        <Button size='small' variant='outlined' startIcon={<PercentageOutlined />} onClick={onAddEvent}>
          Cambio tipo/cuota
        </Button>
        <Button size='small' variant='outlined' startIcon={<EditOutlined />} onClick={onEdit}>
          Editar
        </Button>
        <Button size='small' variant='outlined' color='error' startIcon={<DeleteOutlined />} onClick={onDelete}>
          Eliminar
        </Button>
      </Stack>
    </Stack>
  )
}

export default LoanDetailHeader
