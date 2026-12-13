import type { InvestmentOperationType, InvestmentType } from 'types'

export const operationLabels: Record<InvestmentOperationType, string> = {
  contribution: 'Aportación',
  capital_recovery: 'Recuperación de capital',
  return_generated: 'Rendimiento generado',
  return_collected: 'Rendimiento cobrado'
}

export const investmentTypeLabels: Record<InvestmentType, string> = {
  private_loan: 'Préstamo privado',
  deposit: 'Depósito',
  treasury_bill: 'Letra del Tesoro',
  fund: 'Fondo / inversión a largo plazo',
  other: 'Otro'
}

export const investmentTypes = Object.entries(investmentTypeLabels)
