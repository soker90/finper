import { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { Alert, Grid, MenuItem, TextField, Typography } from '@mui/material'
import { INVESTMENTS } from 'constants/api-paths'
import { ModalGrid } from 'components'
import { useCategories } from 'hooks/useCategories'
import { clearInvestmentSettings, saveInvestmentSettings } from 'services/apiService'
import type { InvestmentSettings } from 'types'

type Props = {
  open: boolean
  onClose: () => void
}

const InvestmentSettingsDialog = ({ open, onClose }: Props) => {
  const { categories } = useCategories()
  const { mutate: mutateCache } = useSWRConfig()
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
      } else {
        await Promise.all([
          mutate(),
          mutateCache(
            (key) => typeof key === 'string' && key.startsWith(`${INVESTMENTS}/`) && key.includes('/matching-transactions'),
            undefined,
            { revalidate: true }
          )
        ])
      }
    } catch {
      setError(failureMessage)
      setIsSaving(false)
      return
    }

    setIsSaving(false)
  }

  const saveCategory = (categoryId: string) => updateSettings({
    save: () => saveInvestmentSettings(categoryId),
    failureMessage: 'No se pudo actualizar la categoría de movimientos.'
  })

  const clearCategory = () => updateSettings({
    save: clearInvestmentSettings,
    failureMessage: 'No se pudo quitar la configuración de movimientos.'
  })

  const handleClose = () => {
    if (!isSaving) {
      setError('')
      onClose()
    }
  }

  const actions = [
    ...(settings?.categoryId
      ? [{ value: 'Quitar configuración', onClick: clearCategory, disabled: isSaving, color: 'error' as const }]
      : []),
    { value: 'Cerrar', onClick: handleClose, disabled: isSaving, variant: 'contained' as const }
  ]

  return (
    <ModalGrid
      show={open}
      onClose={handleClose}
      title='Configuración de movimientos'
      actions={actions}
      cardSx={{
        maxWidth: 680,
        mx: 'auto',
        '& .MuiCardHeader-title': {
          fontSize: '1.25rem',
          fontWeight: 600
        }
      }}
    >
      <Grid size={12}>
        <Typography variant='body1' color='text.secondary'>
          Elige la categoría que utilizas para identificar las aportaciones y recuperaciones en tus movimientos bancarios.
        </Typography>
      </Grid>
      <Grid size={12}>
        <TextField
          select
          fullWidth
          label='Categoría no computable'
          disabled={isSaving}
          value={settings?.categoryId ?? ''}
          onChange={(event) => saveCategory(event.target.value)}
          helperText='Solo se muestran categorías no computables que tienen una categoría padre.'
          slotProps={{
            formHelperText: {
              sx: { fontSize: '0.875rem', mt: 1 }
            }
          }}
        >
          <MenuItem value='' disabled>Selecciona una categoría</MenuItem>
          {categories
            .filter((category) => category.type === 'not_computable' && category.parent)
            .map((category) => (
              <MenuItem key={category._id} value={category._id}>{category.name}</MenuItem>
            ))}
        </TextField>
      </Grid>
      {error && <Grid size={12}><Alert severity='error'>{error}</Alert></Grid>}
    </ModalGrid>
  )
}

export default InvestmentSettingsDialog
