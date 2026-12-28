import { describe, expect, it } from 'vitest'
import type { WealthSnapshot } from './wealth.types'
import { formatCurrency, formatSnapshotDate, getAssetBreakdown, getChartAssets, getNetWorthChange, getTrendSnapshots, getUniqueSnapshots, getWealthLiabilities, getWealthTrend } from './wealth.utils'

const createSnapshot = (overrides: Partial<WealthSnapshot> = {}): WealthSnapshot => ({
  id: 'snapshot-current',
  periodKey: '2026-12',
  capturedAt: 3000,
  liquidity: 1000,
  investmentValue: 2000,
  investmentCapital: 1800,
  investmentPendingReturns: 200,
  pensionValue: 500,
  stocksValue: 1000,
  receivables: 100,
  debtsPayable: 100,
  loansPending: 200,
  creditCardDebt: 50,
  totalAssets: 4600,
  totalLiabilities: 350,
  netWorth: 4250,
  valuationComplete: true,
  ...overrides
})

describe('wealth utilities', () => {
  it('deduplicates snapshots by id and sorts them chronologically', () => {
    const old = createSnapshot({ id: 'old', periodKey: '2026-11', capturedAt: 1000 })
    const current = createSnapshot()
    const updatedCurrent = createSnapshot({ netWorth: 4300 })

    expect(getUniqueSnapshots([current, old], updatedCurrent)).toEqual([old, updatedCurrent])
  })

  it('prefers a persisted monthly snapshot over a provisional valuation', () => {
    const persisted = createSnapshot({ id: 'snapshot-december', periodKey: '2026-12' })
    const pending = createSnapshot({ id: 'pending-2026-12', periodKey: '2026-12', capturedAt: 4000, valuationComplete: false, netWorth: null })
    const older = createSnapshot({ id: 'snapshot-november', periodKey: '2026-11', capturedAt: 1000 })

    expect(getUniqueSnapshots([older, persisted], pending)).toEqual([older, persisted])
  })

  it('deduplicates persisted snapshots by period even if their ids differ', () => {
    const older = createSnapshot({ id: 'snapshot-old', periodKey: '2026-12', capturedAt: 1000 })
    const newer = createSnapshot({ id: 'snapshot-new', periodKey: '2026-12', capturedAt: 2000 })

    expect(getUniqueSnapshots([older], newer)).toEqual([newer])
  })

  it('calculates net worth change and avoids dividing by a zero baseline', () => {
    expect(getNetWorthChange(createSnapshot(), createSnapshot({ netWorth: 4000 }))).toEqual({
      amount: 250,
      percentage: 6.25
    })
    expect(getNetWorthChange(createSnapshot(), createSnapshot({ netWorth: 0 }))).toEqual({
      amount: 4250,
      percentage: null
    })
  })

  it('limits history ranges by calendar period without mutating the source array', () => {
    const snapshots = Array.from({ length: 40 }, (_, index) => {
      const date = new Date(2023, 8 + index, 1)
      const periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      return createSnapshot({ id: String(index), periodKey })
    })

    expect(getTrendSnapshots(snapshots, '6m')).toHaveLength(6)
    expect(getTrendSnapshots(snapshots, '6m')[0].periodKey).toBe('2026-07')
    expect(getTrendSnapshots(snapshots, '1y')).toHaveLength(12)
    expect(getTrendSnapshots(snapshots, '3y')).toHaveLength(36)
    expect(getTrendSnapshots(snapshots, 'all')).toBe(snapshots)
    expect(snapshots).toHaveLength(40)
  })

  it('does not invert percentage changes when the previous net worth is negative', () => {
    expect(getNetWorthChange(createSnapshot({ netWorth: -500 }), createSnapshot({ netWorth: -1000 }))).toEqual({ amount: 500, percentage: null })
  })

  it('builds one shared asset breakdown and excludes unavailable values from the chart', () => {
    const snapshot = createSnapshot({ stocksValue: null })
    const breakdown = getAssetBreakdown(snapshot, ['a', 'b', 'c', 'd', 'e'])

    expect(breakdown.find(asset => asset.label === 'Acciones')).toMatchObject({
      value: null,
      percentage: null,
      color: 'd'
    })
    expect(getChartAssets(breakdown)).toEqual([
      { label: 'Liquidez', value: 1000, color: 'a', percentage: 1000 / 4600 * 100 },
      { label: 'Inversiones', value: 2000, color: 'b', percentage: 2000 / 4600 * 100 },
      { label: 'Planes de pensiones', value: 500, color: 'c', percentage: 500 / 4600 * 100 },
      { label: 'Deudas a cobrar', value: 100, color: 'e', percentage: 100 / 4600 * 100 }
    ])
  })

  it('does not calculate percentages when assets have no positive total', () => {
    const breakdown = getAssetBreakdown(createSnapshot({ totalAssets: 0 }), ['a', 'b', 'c', 'd', 'e'])

    expect(breakdown.every(asset => asset.percentage === null)).toBe(true)
  })

  it('maps liabilities and trend points from the snapshot', () => {
    const snapshot = createSnapshot()
    expect(getWealthLiabilities(snapshot, ['light', 'main', 'dark'])).toEqual([
      { label: 'Deudas a pagar', value: 100, color: 'light' },
      { label: 'Préstamos pendientes', value: 200, color: 'main' },
      { label: 'Tarjetas pendientes', value: 50, color: 'dark' }
    ])
    expect(getWealthTrend([snapshot])).toEqual([{
      period: '2026-12',
      netWorth: 4250,
      assets: 4600,
      liabilities: 350
    }])
    expect(getWealthTrend([createSnapshot({ valuationComplete: false, netWorth: null })])[0]).toMatchObject({ netWorth: null, assets: null })
  })

  it('formats snapshot dates with the shared Spanish date formatter', () => {
    expect(formatSnapshotDate(new Date('2026-12-21T10:00:00Z').getTime())).toContain('2026')
  })

  it('formats nullable currency values consistently', () => {
    expect(formatCurrency(null, value => `${value} EUR`)).toBe('No disponible')
    expect(formatCurrency(12, value => `${value} EUR`)).toBe('12 EUR')
  })
})
