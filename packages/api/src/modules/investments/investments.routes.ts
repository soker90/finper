import { Router } from 'express'
import authMiddleware from '../../middlewares/auth.middleware'
import { db } from '../../db'
import { createInvestmentsRepository } from './investments.repository'
import { InvestmentsService } from './investments.service'
import { InvestmentsController } from './investments.controller'

export const investmentsRoutes = Router()
const service = new InvestmentsService(createInvestmentsRepository(db))
const controller = new InvestmentsController(service)

investmentsRoutes.get('/settings', authMiddleware, controller.settings.bind(controller))
investmentsRoutes.put('/settings', authMiddleware, controller.setSettings.bind(controller))
investmentsRoutes.get('/', authMiddleware, controller.list.bind(controller))
investmentsRoutes.post('/', authMiddleware, controller.create.bind(controller))
investmentsRoutes.get('/:id/matching-transactions', authMiddleware, controller.matchingTransactions.bind(controller))
investmentsRoutes.get('/:id', authMiddleware, controller.detail.bind(controller))
investmentsRoutes.post('/:id/operations', authMiddleware, controller.addOperation.bind(controller))
