import useSWR from 'swr'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import { PlusOutlined } from '@ant-design/icons'
import { HeaderButtons, LoadingList, MainCard } from 'components'
import { INVESTMENTS } from 'constants/api-paths'
import { InvestmentsSummary } from './components'
import InvestmentDialogs from './components/InvestmentDialogs'
import InvestmentList from './components/InvestmentList'
import InvestmentSettingsCard from './components/InvestmentSettingsCard'
import useInvestmentActions from './hooks/useInvestmentActions'
import useInvestmentDialogState from './hooks/useInvestmentDialogState'
import type { Investment } from 'types'

const Investments = () => {
  const { data: investments = [], error, isLoading, mutate } = useSWR<Investment[]>(INVESTMENTS)
  const dialogState = useInvestmentDialogState()
  const actions = useInvestmentActions({ state: dialogState, mutateInvestments: mutate })

  if (isLoading) return <LoadingList />
  if (error) return <Alert severity='error' action={<Button onClick={() => mutate()}>Reintentar</Button>}>No se pudieron cargar las inversiones.</Alert>

  const totals = investments.reduce((summary, investment) => ({
    contributed: summary.contributed + investment.contributed,
    recovered: summary.recovered + investment.recovered,
    outstanding: summary.outstanding + investment.outstanding,
    generated: summary.generated + investment.returnGenerated,
    collected: summary.collected + investment.returnCollected
  }), { contributed: 0, recovered: 0, outstanding: 0, generated: 0, collected: 0 })
  const handleCreate = dialogState.openCreateDialog
  const handleEditInvestment = dialogState.openInvestmentForEdit
  const handleDeleteInvestment = dialogState.openInvestmentForDelete
  const handleEditOperation = dialogState.openOperationForEdit
  const handleDeleteOperation = dialogState.openOperationForDelete
  const handleCompleteInvestment = dialogState.openInvestmentForCompletion
  const handleAddOperation = dialogState.openOperationForCreate

  return (
    <>
      <HeaderButtons
        buttons={[{
          Icon: PlusOutlined,
          title: 'Nueva inversión',
          onClick: handleCreate
        }]}
        desktopSx={{ marginTop: -7 }}
      />
      <InvestmentSettingsCard />
      {investments.length > 0 && <InvestmentsSummary totals={totals} />}
      {investments.length === 0
        ? <EmptyInvestments onCreate={handleCreate} />
        : <InvestmentList
            investments={investments}
            saving={dialogState.saving}
            onEditInvestment={handleEditInvestment}
            onDeleteInvestment={handleDeleteInvestment}
            onEditOperation={handleEditOperation}
            onDeleteOperation={handleDeleteOperation}
            onCompleteInvestment={handleCompleteInvestment}
            onAddOperation={handleAddOperation}
          />}
      <InvestmentDialogs state={dialogState} actions={actions} />
    </>
  )
}

const EmptyInvestments = ({ onCreate }: { onCreate: () => void }) => (
  <MainCard contentSX={{ p: { xs: 2.5, sm: 4 } }}>
    <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
      <Box sx={{ width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'action.hover', color: 'primary.main' }}>
        <PlusOutlined style={{ fontSize: 22 }} />
      </Box>
      <Typography variant='h5'>Todavía no tienes inversiones</Typography>
      <Typography variant='body2' color='text.secondary' sx={{ maxWidth: 420 }}>
        Registra una inversión para llevar el seguimiento del capital aportado, las recuperaciones y los rendimientos.
      </Typography>
      <Button variant='contained' startIcon={<PlusOutlined />} onClick={onCreate}>Crear inversión</Button>
    </Stack>
  </MainCard>
)

export default Investments
