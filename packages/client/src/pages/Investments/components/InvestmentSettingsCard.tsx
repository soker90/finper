import { useState } from 'react'
import useSWR from 'swr'
import { Alert, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { MainCard } from 'components'
import { INVESTMENTS } from 'constants/api-paths'
import { useCategories } from 'hooks/useCategories'
import { clearInvestmentSettings, saveInvestmentSettings } from 'services/apiService'
import type { InvestmentSettings } from 'types'

const InvestmentSettingsCard = () => {
  const { categories } = useCategories()
  const { data: settings, mutate } = useSWR<InvestmentSettings | null>(`${INVESTMENTS}/settings`)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const updateSettings = async ({
    save,
    failureMessage
  }: {
    save: () => Promise<{ error?: string }>
    failureMessage: string
  }) => {
    setIsSaving(true)
    setError('')

    try {
      const result = await save()
      if (result.error) {
        setError(result.error)
        return
      }

      await mutate()
    } catch {
      setError(failureMessage)
    } finally {
      setIsSaving(false)
    }
  }

  const saveCategory = (categoryId: string) => updateSettings({
    save: () => saveInvestmentSettings(categoryId),
    failureMessage: 'No se pudo actualizar la categoría de movimientos.'
  })

  const clearCategory = () => updateSettings({
    save: clearInvestmentSettings,
    failureMessage: 'No se pudo quitar la configuración de movimientos.'
  })

  return (
    <MainCard title='Categoría de movimientos' contentSX={{ p: 2.25 }} sx={{ mb: 2 }}>
      <Stack spacing={1}>
        <Typography variant='body2' color='text.secondary'>
          Selecciona la categoría no computable que identifica las aportaciones y recuperaciones en tus movimientos bancarios.
        </Typography>
        <TextField
          select
          fullWidth
          size='small'
          label='Categoría no computable'
          disabled={isSaving}
          value={settings?.categoryId ?? ''}
          onChange={(event) => saveCategory(event.target.value)}
        >
          <MenuItem value='' disabled>Selecciona una categoría</MenuItem>
          {categories
            .filter((category) => category.type === 'not_computable' && category.parent)
            .map((category) => (
              <MenuItem key={category._id} value={category._id}>{category.name}</MenuItem>
            ))}
        </TextField>
        {settings?.categoryId && (
          <Button size='small' color='inherit' sx={{ alignSelf: 'flex-start' }} disabled={isSaving} onClick={clearCategory}>
            Quitar configuración
          </Button>
        )}
        {error && <Alert severity='error'>{error}</Alert>}
      </Stack>
    </MainCard>
  )
}

export default InvestmentSettingsCard
