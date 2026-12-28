import { Router } from 'express'
import { db } from '../../db'
import authMiddleware from '../../middlewares/auth.middleware'
import { createDashboardRepository } from '../dashboard/dashboard.repository'
import { createInvestmentsRepository } from '../investments/investments.repository'
import { InvestmentsService } from '../investments/investments.service'
import { createPensionPlansRepository } from '../pension-plans/pension-plans.repository'
import { PensionPlansService } from '../pension-plans/pension-plans.service'
import { stockService } from '../stocks/stocks.service'
import { createWealthRepository } from './wealth.repository'
import { WealthService } from './wealth.service'
import { WealthController } from './wealth.controller'

const router = Router()
const service = new WealthService(
  createWealthRepository(db),
  createDashboardRepository(db),
  new InvestmentsService(createInvestmentsRepository(db)),
  new PensionPlansService(createPensionPlansRepository(db)),
  stockService
)
const controller = new WealthController(service)

// The first authenticated read intentionally creates the user's immutable monthly snapshot.
// Subsequent reads are idempotent and return the already captured period.
router.get('/current', authMiddleware, controller.current)
router.get('/history', authMiddleware, controller.history)

export const wealthRoutes = router
