import { CardActionArea, LinearProgress, Box, Stack, Typography } from '@mui/material'

import { MainCard } from 'components'
import { BankIcon } from 'components/icons'
import { Account, Loan } from 'types'
import { format } from 'utils'

interface Props {
  loan: Loan
  linkedAccount?: Account
  onClick: (loan: Loan) => void
}

const LoanCard = ({ loan, linkedAccount, onClick }: Props) => {
  const progress = loan.initialAmount > 0
    ? Math.round(((loan.initialAmount - loan.pendingAmount) / loan.initialAmount) * 100)
    : 0

  return (
    <MainCard content={false} sx={{ height: '100%' }}>
      <CardActionArea
        onClick={() => onClick(loan)}
        sx={{ height: '100%', textAlign: 'left' }}
      >
        <Box sx={{ p: 2.25 }}>
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
              <Typography variant='h6' color='textSecondary' noWrap>
                {loan.name}
              </Typography>
              <BankIcon name={linkedAccount?.bank ?? ''} width={28} height={28} />
            </Box>

            <Typography variant='h4' color='inherit'>
              {format.euro(loan.pendingAmount)}
              <Typography component='span' variant='body2' color='textSecondary' sx={{ ml: 1 }}>
                pendiente
              </Typography>
            </Typography>

            <LinearProgress
              variant='determinate'
              value={progress}
              sx={{ height: 6, borderRadius: 3 }}
              color='primary'
            />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant='caption' color='textSecondary'>
                Cuota: {format.euro(loan.monthlyPayment)}/mes
              </Typography>
              <Typography variant='caption' color='textSecondary'>
                {progress}% amortizado
              </Typography>
            </Box>

            <Typography variant='caption' color='textSecondary'>
              TIN: {loan.interestRate}%
            </Typography>
          </Stack>
        </Box>
      </CardActionArea>
    </MainCard>
  )
}

export default LoanCard
