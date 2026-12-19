// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { SWRConfig } from 'swr'
import { server } from '../../mock/server'
import { render } from '../../test/testUtils'
import Dashboard from './index'

// Wrap in a fresh SWR cache so previous test data does not bleed through
const renderWithFreshCache = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <Dashboard />
    </SWRConfig>
  )

describe('Dashboard', () => {
  // ── Estado inicial ────────────────────────────────────────────────────────
  it('renders loading state initially', () => {
    const { container } = renderWithFreshCache()

    const skeleton = container.querySelector('.MuiSkeleton-root')
    expect(skeleton).toBeDefined()
  })

  it('shows error state and retry button when /dashboard/stats fails', async () => {
    server.use(
      http.get('/dashboard/stats', () => {
        return HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 })
      })
    )

    const { findByText } = renderWithFreshCache()

    expect(await findByText('Error al cargar el dashboard')).toBeDefined()
    expect(await findByText('Reintentar')).toBeDefined()
  })

  // ── KpiSummary ────────────────────────────────────────────────────────────
  describe('KpiSummary', () => {
    it('renders the patrimony breakdown and monthly KPI card titles', async () => {
      const { findByText, findAllByText } = renderWithFreshCache()

      expect(await findByText('Resumen')).toBeDefined()
      expect(await findByText('Liquidez')).toBeDefined()
      expect(await findByText('Deudas personales')).toBeDefined()
      expect((await findAllByText('Inversiones')).length).toBeGreaterThan(0)
      expect((await findAllByText('Mes actual')).length).toBeGreaterThan(0)
      expect((await findAllByText('Patrimonio Neto')).length).toBeGreaterThan(0)
      expect(await findByText('Ingresos del Mes')).toBeDefined()
      expect(await findByText('Gastos del Mes')).toBeDefined()
    })
  })

  // ── TrendsSection ─────────────────────────────────────────────────────────
  describe('TrendsSection', () => {
    it('renders section title and chart card title', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Tendencias')).toBeDefined()
      expect(await findByText(/Ingresos vs Gastos/)).toBeDefined()
    })

    it('renders Tickets pendientes label when module is enabled', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Tickets pendientes')).toBeDefined()
    })

    it('hides tickets widget when endpoint returns 503', async () => {
      server.use(
        http.get('/tickets', () => HttpResponse.json({ message: 'Tickets module not configured' }, { status: 503 }))
      )

      const { findByText, findAllByText, queryByText } = renderWithFreshCache()
      await findByText('Tendencias')

      expect(queryByText('Tickets pendientes')).toBeNull()
    })

    it('renders Tasa de Ahorro and Deudas Totales labels', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Tasa de Ahorro (mes actual)')).toBeDefined()
      expect(await findByText('Deudas personales')).toBeDefined()
    })
  })

  // ── SpendingRhythm ────────────────────────────────────────────────────────
  describe('SpendingRhythm', () => {
    it('renders section title and velocity card', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Ritmo de gasto')).toBeDefined()
      expect(await findByText('Velocidad de gasto')).toBeDefined()
    })

    it('renders daily average and runway KPI titles', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Gasto diario medio')).toBeDefined()
      expect(await findByText('Colchón financiero')).toBeDefined()
    })
  })

  // ── BudgetSection ─────────────────────────────────────────────────────────
  describe('BudgetSection', () => {
    it('renders section title and budget card titles', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Presupuesto y distribución')).toBeDefined()
      expect(await findByText('Presupuesto gastos')).toBeDefined()
      expect(await findByText('Presupuesto ingresos')).toBeDefined()
    })

    it('keeps the pension detail card alongside account distribution', async () => {
      const { findByText, findAllByText } = renderWithFreshCache()

      expect(await findByText('Distribución por cuentas')).toBeDefined()
      expect((await findAllByText('Pensión')).length).toBeGreaterThan(0)
    })
  })

  describe('InvestmentsSection', () => {
    it('renders compact cards for each investment category and stock performance', async () => {
      server.use(
        http.get('/stocks/summary', () => HttpResponse.json({ totalCost: 100, totalValue: 125 }))
      )

      const { findByText, queryByText } = renderWithFreshCache()

      expect(await findByText('Cartera total')).toBeDefined()
      expect(await findByText('Otras inversiones')).toBeDefined()
      expect(await findByText('Planes de pensiones')).toBeDefined()
      expect(await findAllByText((_, element) => element?.textContent?.includes('25.00 %') ?? false)).not.toHaveLength(0)
      expect(queryByText('Distribución de la cartera')).toBeNull()
    })
  })

  // ── MonthAnalysis ─────────────────────────────────────────────────────────
  describe('MonthAnalysis', () => {
    it('renders section title and both analysis card titles', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Análisis del mes')).toBeDefined()
      expect(await findByText('Top gastos por categoría')).toBeDefined()
      expect(await findByText('Top tiendas')).toBeDefined()
    })
  })

  describe('HealthScoreSection', () => {
    const baseStats = {
      totalBalance: 1000,
      totalDebts: 0,
      totalCreditCardDebt: 0,
      totalLiabilities: 0,
      investmentValue: 0,
      investmentCapital: 0,
      investmentPendingReturns: 0,
      pensionValue: 0,
      netWorth: 1000,
      monthlyIncome: 2000,
      monthlyExpenses: 500,
      savingsRate: 75,
      topExpenseCategories: [],
      topStores: [],
      monthlyTrend: { income: { current: 2000, previous: 1800 }, expenses: { current: 500, previous: 600 } },
      last6Months: [],
      dailyAvgExpense: 16,
      projectedMonthlyExpense: 500,
      cashRunwayMonths: 2,
      expenseVelocity: { currentMonth: [], previousMonth: [] },
      pension: null,
      pensionReturnPct: 0,
      budgetAdherencePct: 100,
      healthScore: { total: 70, savingsRate: 80, debtRatio: 100, budgetAdherence: 100, cashRunway: 33, pensionReturn: 0 }
    }

    it('renders section title and score card', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('Salud financiera')).toBeDefined()
      expect(await findByText('Score financiero')).toBeDefined()
      expect(await findByText('Consejos')).toBeDefined()
    })

    it('renders all sub-score labels', async () => {
      const { findByText, findAllByText } = renderWithFreshCache()

      expect(await findByText('Tasa de ahorro')).toBeDefined()
      expect(await findByText('Ratio deuda')).toBeDefined()
      expect(await findByText('Presupuesto')).toBeDefined()
      expect(await findByText('Colchón')).toBeDefined()
      // 'Pensión' also appears as BudgetSection card title
      const pensionEls = await findAllByText('Pensión')
      expect(pensionEls.length).toBeGreaterThanOrEqual(1)
    })

    it('renders score gauge label "de 100"', async () => {
      const { findByText } = renderWithFreshCache()

      expect(await findByText('de 100')).toBeDefined()
    })

    it('renders insights from the backend as Alerts or empty state', async () => {
      const { container, findByText } = renderWithFreshCache()

      // Wait for the dashboard to finish loading
      await findByText('Salud financiera')

      // Either at least one MUI Alert is rendered (insights present) or the empty-state message
      const alerts = container.querySelectorAll('.MuiAlert-root')
      const hasEmptyState = await findByText('No hay consejos disponibles en este momento.')
        .then(() => true)
        .catch(() => false)

      expect(alerts.length > 0 || hasEmptyState).toBe(true)
    })

    it('shows empty state message when insights array is empty', async () => {
      server.use(
        http.get('/dashboard/stats', () => HttpResponse.json({ ...baseStats, insights: [] }))
      )

      const { findByText } = renderWithFreshCache()
      expect(await findByText('No hay consejos disponibles en este momento.')).toBeDefined()
    })

    it('renders insight titles and applies correct severity styles', async () => {
      server.use(
        http.get('/dashboard/stats', () => HttpResponse.json({
          ...baseStats,
          insights: [
            { type: 'warning', title: 'Gasto disparado', message: 'Has gastado más de lo habitual en Restaurantes.' },
            { type: 'success', title: '¡Racha de ahorro!', message: 'Llevas 3 meses ahorrando más del 20%.' },
            { type: 'critical', title: 'Presupuesto en riesgo', message: 'Agotarás tu presupuesto de Ocio en 5 días.' }
          ]
        }))
      )

      const { findByText, container } = renderWithFreshCache()

      expect(await findByText('Gasto disparado')).toBeDefined()
      expect(await findByText('¡Racha de ahorro!')).toBeDefined()
      expect(await findByText('Presupuesto en riesgo')).toBeDefined()

      // MUI Alert severity classes (v9: uses colorX + variant classes)
      const warningAlert = container.querySelector('.MuiAlert-colorWarning')
      const successAlert = container.querySelector('.MuiAlert-colorSuccess')
      const errorAlert = container.querySelector('.MuiAlert-colorError')

      expect(warningAlert).not.toBeNull()
      expect(successAlert).not.toBeNull()
      expect(errorAlert).not.toBeNull()
    })

    it('groups pension movements from several plans by month instead of by individual movement', async () => {
      const movement = { employeeAmount: 100, employeeUnits: 5, companyAmount: 50, companyUnits: 2, value: 10 }
      server.use(
        http.get('/dashboard/stats', () => HttpResponse.json({
          ...baseStats,
          insights: [],
          pension: {
            employeeAmount: 400,
            companyAmount: 200,
            total: 600,
            transactions: [
              // Two movements in the same month (e.g. two different plans contributing in January)...
              { ...movement, date: Date.UTC(2024, 0, 5) },
              { ...movement, date: Date.UTC(2024, 0, 20) },
              // ...and one movement each in two other months.
              { ...movement, date: Date.UTC(2024, 1, 10) },
              { ...movement, date: Date.UTC(2024, 2, 15) }
            ]
          }
        }))
      )

      const { findByText, queryByText } = renderWithFreshCache()

      // 4 movements across 3 distinct months -> the label must reflect months, not movements.
      expect(await findByText('Evolución (últimos 3 meses con aportaciones)')).toBeDefined()
      expect(queryByText('Evolución (últimos 4 meses con aportaciones)')).toBeNull()
    })
  })
})
