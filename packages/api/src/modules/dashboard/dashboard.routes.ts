import { Router } from 'express'
import loggerHandler from '../../utils/logger'
import authMiddleware from '../../middlewares/auth.middleware'
import { db } from '../../db'
import { createDashboardRepository } from './dashboard.repository'
import { createInvestmentsRepository } from '../investments/investments.repository'
import { InvestmentsService } from '../investments/investments.service'
import { createPensionPlansRepository } from '../pension-plans/pension-plans.repository'
import { PensionPlansService } from '../pension-plans/pension-plans.service'
import { DashboardService } from './dashboard.service'
import { DashboardController } from './dashboard.controller'

export const dashboardRoutes = Router()

const repository = createDashboardRepository(db)
const investmentsService = new InvestmentsService(createInvestmentsRepository(db))
const pensionPlansService = new PensionPlansService(createPensionPlansRepository(db))
const dashboardService = new DashboardService(repository, investmentsService, pensionPlansService)
const c = new DashboardController({ dashboardService, loggerHandler: loggerHandler('DashboardController') })

dashboardRoutes.get('/stats', authMiddleware, c.stats.bind(c))
