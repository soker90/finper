// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { fireEvent, waitFor } from '@testing-library/react'
import { http, HttpResponse, delay } from 'msw'
import { SWRConfig } from 'swr'
import { FINPER_TOKEN } from 'config'
import { server } from '../../mock/server'
import { render } from '../../test/testUtils'
import Wealth from './index'

const currentSnapshot = {
  id: 'snapshot-current',
  periodKey: '2026-12',
  capturedAt: new Date('2026-12-21T10:00:00Z').getTime(),
  liquidity: 12000,
  investmentValue: 25000,
  investmentCapital: 23000,
  investmentPendingReturns: 2000,
  pensionValue: 8000,
  stocksValue: 5000,
  receivables: 500,
  debtsPayable: 1000,
  loansPending: 2000,
  creditCardDebt: 300,
  totalAssets: 50500,
  totalLiabilities: 3300,
  netWorth: 47200,
  valuationComplete: true,
  breakdown: JSON.stringify({
    investments: [{
      id: 'investment-1',
      name: 'Depósito a plazo',
      type: 'deposit',
      outstanding: 23000,
      returnGenerated: 2500,
      returnCollected: 500
    }],
    stockPositions: [{
      ticker: 'ETF.MC',
      name: 'ETF España',
      shares: 10,
      currentPrice: 500,
      currentValue: 5000
    }]
  })
}

const TEST_SESSION_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VybmFtZSI6InRlc3QiLCJpYXQiOjE2NTc0MDg5NDEsImV4cCI6MjA1NzQxMjU0MX0.rkv9hF9TF0f9ebqgzEUJlsetHTFPdvzA9oyps1SF1l4'

const renderWealth = () => {
  localStorage.setItem(FINPER_TOKEN, TEST_SESSION_TOKEN)
  server.use(
    http.get('/auth/me', () => new HttpResponse(null, { headers: { Token: TEST_SESSION_TOKEN } }))
  )

  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0, shouldRetryOnError: false }}>
      <Wealth />
    </SWRConfig>
  )
}

const mockWealth = (current: Record<string, unknown> = currentSnapshot, history: Array<Record<string, unknown>> = []) => {
  server.use(
    http.get('/wealth/current', () => HttpResponse.json(current)),
    http.get('/wealth/history', () => HttpResponse.json(history))
  )
}

describe('Wealth page', () => {
  it('shows the loading state while the current snapshot is being fetched', async () => {
    server.use(
      http.get('/wealth/current', async () => {
        await delay('infinite')
        return HttpResponse.json(currentSnapshot)
      }),
      http.get('/wealth/history', () => HttpResponse.json([]))
    )

    const { container } = renderWealth()
    await waitFor(() => {
      expect(container.querySelector('.MuiSkeleton-root')).not.toBeNull()
    })
  })

  it('renders the current net worth and the asset and liability breakdown', async () => {
    mockWealth(currentSnapshot, [currentSnapshot])

    const { findByText, findAllByText } = renderWealth()

    expect(await findByText('Patrimonio')).toBeDefined()
    expect(await findByText('Valoración completa')).toBeDefined()
    expect((await findAllByText('Patrimonio neto')).length).toBeGreaterThan(0)
    expect(await findByText('Composición de activos')).toBeDefined()
    expect((await findAllByText('Pasivos')).length).toBeGreaterThan(0)
    expect(await findByText('Evolución del patrimonio')).toBeDefined()
    expect(await findByText(/Fotografía de\s*2026-12/)).toBeDefined()
  })

  it('explains why net worth is unavailable when stock prices are missing', async () => {
    mockWealth({
      ...currentSnapshot,
      stocksValue: null,
      netWorth: null,
      valuationComplete: false
    })

    const { findByText, findAllByText } = renderWealth()

    expect(await findByText('Valoración parcial')).toBeDefined()
    expect(await findByText(/no se puede calcular una valoración completa en euros/i)).toBeDefined()
    expect((await findAllByText('No disponible')).length).toBeGreaterThanOrEqual(2)
  })

  it('explains that a provisional valuation is not yet persisted in history', async () => {
    mockWealth({
      ...currentSnapshot,
      id: 'pending-2026-12',
      stocksValue: null,
      netWorth: null,
      valuationComplete: false
    })

    const { findByText } = renderWealth()

    expect(await findByText(/todavía no se ha guardado en el histórico/i)).toBeDefined()
  })

  it('shows an empty state when no previous snapshots exist', async () => {
    mockWealth(currentSnapshot, [])

    const { findByText } = renderWealth()

    expect(await findByText('Tu evolución empezará a tomar forma aquí')).toBeDefined()
  })

  it('renders historical snapshots in reverse chronological order', async () => {
    const older = {
      ...currentSnapshot,
      id: 'snapshot-old',
      periodKey: '2026-11',
      capturedAt: new Date('2026-11-15T10:00:00Z').getTime(),
      netWorth: 45000
    }
    const newer = {
      ...currentSnapshot,
      id: 'snapshot-new',
      periodKey: '2026-12',
      capturedAt: new Date('2026-12-15T10:00:00Z').getTime(),
      netWorth: 47000
    }
    mockWealth(newer, [older, newer])

    const { findByText, findAllByText, getByRole, container } = renderWealth()

    expect(await findByText('Evolución del patrimonio')).toBeDefined()
    expect(await findByText('Histórico de capturas')).toBeDefined()
    fireEvent.click(getByRole('button', { name: 'Consultar histórico' }))
    expect(await findByText('2026-11')).toBeDefined()
    expect((await findAllByText('2026-12')).length).toBeGreaterThan(0)
    expect((await findAllByText(/47\.000\s*€/)).length).toBeGreaterThan(0)
    expect((await findAllByText(/45\.000\s*€/)).length).toBeGreaterThan(0)
    const periods = Array.from(container.querySelectorAll('tbody tr')).map(row => row.textContent)
    expect(periods[0]).toContain('2026-12')
    expect(periods[1]).toContain('2026-11')
  })

  it('shows and retries a failed history request independently from the current snapshot', async () => {
    let attempts = 0
    server.use(
      http.get('/wealth/current', () => HttpResponse.json(currentSnapshot)),
      http.get('/wealth/history', () => {
        attempts += 1
        return attempts === 1
          ? HttpResponse.json({ message: 'Unavailable' }, { status: 500 })
          : HttpResponse.json([currentSnapshot])
      })
    )

    const { findByText, findAllByRole, getByRole, getAllByRole } = renderWealth()

    expect(await findByText('Patrimonio')).toBeDefined()
    fireEvent.click(getByRole('button', { name: 'Consultar histórico' }))
    expect(await findByText('No se ha podido cargar el histórico.')).toBeDefined()
    fireEvent.click(getAllByRole('button', { name: 'Reintentar' })[0])
    expect(await findAllByRole('row')).toHaveLength(2)
  })

  it('offers retry when the current snapshot endpoint fails', async () => {
    server.use(
      http.get('/wealth/current', () => HttpResponse.json({ message: 'Internal Server Error' }, { status: 500 })),
      http.get('/wealth/history', () => HttpResponse.json([]))
    )

    const { findByText } = renderWealth()

    expect(await findByText('No se ha podido cargar el patrimonio.')).toBeDefined()
    expect(await findByText('Reintentar')).toBeDefined()
  })
})
