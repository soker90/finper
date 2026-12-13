import { Grid } from '@mui/material'
import InvestmentCard from './InvestmentCard'
import { investmentTypeLabels, operationLabels } from '../constants'
import type { Investment, InvestmentOperation } from 'types'

type Props = {
  investments: Investment[]
  saving: boolean
  onEditInvestment: (investment: Investment) => void
  onDeleteInvestment: (investment: Investment) => void
  onEditOperation: (investment: Investment, operation: InvestmentOperation) => void
  onDeleteOperation: (investment: Investment, operation: InvestmentOperation) => void
  onCompleteInvestment: (investment: Investment) => void
  onAddOperation: (investment: Investment) => void
}

const InvestmentList = ({
  investments,
  saving,
  onEditInvestment,
  onDeleteInvestment,
  onEditOperation,
  onDeleteOperation,
  onCompleteInvestment,
  onAddOperation
}: Props) => (
  <Grid container spacing={2}>
    {investments.map((investment) => (
      <Grid key={investment._id} size={{ xs: 12, md: 6 }}>
        <InvestmentCard
          item={investment}
          labels={operationLabels}
          typeLabels={investmentTypeLabels}
          saving={saving}
          onEdit={onEditInvestment}
          onDelete={onDeleteInvestment}
          onEditOperation={onEditOperation}
          onDeleteOperation={onDeleteOperation}
          onComplete={onCompleteInvestment}
          onAddOperation={onAddOperation}
        />
      </Grid>
    ))}
  </Grid>
)

export default InvestmentList
