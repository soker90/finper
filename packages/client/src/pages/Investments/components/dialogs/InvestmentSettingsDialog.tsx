import { useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { INVESTMENTS } from 'constants/api-paths'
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

  return (
    <Dialog fullWidth maxWidth='sm' open={open} onClose={handleClose}>
      <DialogTitle>Configuración de movimientos</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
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
          {error && <Alert severity='error'>{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between' }}>
        {settings?.categoryId
          ? <Button color='inherit' disabled={isSaving} onClick={clearCategory}>Quitar configuración</Button>
          : <span />}
        <Button disabled={isSaving} onClick={handleClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  )
}

export default InvestmentSettingsDialog
