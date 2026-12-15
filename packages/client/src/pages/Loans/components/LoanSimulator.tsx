import { useState, type ChangeEvent } from 'react'
import { Alert, Box, CircularProgress, Slider, Stack, TextField, Typography } from '@mui/material'

import { MainCard } from 'components'
import { useDebouncedValue } from 'hooks'
import { format } from 'utils'

import { useLoanSimulation } from '../hooks'
import SimulationOptionCard from './SimulationOptionCard'

interface Props {
  loanId: string
  monthlyPayment: number
  pendingAmount: number
}

const DEBOUNCE_MS = 400

const LoanSimulator = ({ loanId, monthlyPayment, pendingAmount }: Props) => {
  const [lumpSum, setLumpSum] = useState(0)
  const debouncedLumpSum = useDebouncedValue(lumpSum, DEBOUNCE_MS)
  const { result, loading, error } = useLoanSimulation(loanId, debouncedLumpSum)

  const maxAmount = Math.floor(pendingAmount)

  const handleSliderChange = (_sliderEvent: Event, value: number | number[]) => {
    setLumpSum(value as number)
  }

  const handleInputChange = (changeEvent: ChangeEvent<HTMLInputElement>) => {
    const rawInputValue = changeEvent.target.value
    if (rawInputValue === '') {
      setLumpSum(0)
      return
    }

    const parsedValue = Math.floor(Number(rawInputValue))
    if (!isNaN(parsedValue)) {
      setLumpSum(Math.min(Math.max(0, parsedValue), maxAmount))
    } else {
      setLumpSum(0)
    }
  }

  return (
    <MainCard title='Simulador de amortización' contentSX={{ p: 2.25 }}>
      <Stack spacing={2}>
        <Typography variant='body2' color='textSecondary'>
          ¿Qué pasa si hago un pago puntual de capital?
        </Typography>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
        >
          <Slider
            value={lumpSum}
            onChange={handleSliderChange}
            min={0}
            max={maxAmount}
            step={1}
            valueLabelDisplay='auto'
            valueLabelFormat={(value) => format.euro(value)}
            aria-label='Importe del pago puntual'
            sx={{ flex: 1 }}
          />
          <TextField
            type='number'
            value={lumpSum}
            onChange={handleInputChange}
            slotProps={{ htmlInput: { min: 0, max: maxAmount, step: 1 } }}
            label='Importe'
            size='small'
            sx={{ width: { xs: '100%', sm: 160 }, flexShrink: 0 }}
          />
        </Stack>

        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {error && <Alert severity='error'>{error}</Alert>}

        {result && !loading && (
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              useFlexGap
              sx={{ flexWrap: 'wrap' }}
            >
              <Typography variant='body2' color='textSecondary'>
                Pago puntual: {format.euro(result.lumpSum)} · Capital restante: {format.euro(pendingAmount - result.lumpSum)}
              </Typography>
              {result.originalEndDate && (
                <Typography variant='body2' color='textSecondary'>
                  Fin actual: {format.date(result.originalEndDate)}
                </Typography>
              )}
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems='stretch'>
              <SimulationOptionCard
                title='Reducir tiempo'
                chipLabel='Misma cuota'
                option={result.optionA}
                variant='reduceTerm'
              />
              <SimulationOptionCard
                title='Reducir cuota'
                chipLabel='Mismo plazo'
                option={result.optionB}
                variant='reduceQuota'
                originalMonthlyPayment={result.originalMonthlyPayment}
              />
            </Stack>
          </Stack>
        )}
      </Stack>
    </MainCard>
  )
}

export default LoanSimulator
