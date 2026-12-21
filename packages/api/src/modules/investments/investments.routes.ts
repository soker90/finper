import { Router } from 'express'
import authMiddleware from '../../middlewares/auth.middleware'
import { db } from '../../db'
import { createInvestmentsRepository } from './investments.repository'
import { InvestmentsService } from './investments.service'
import { InvestmentsController } from './investments.controller'
import { createSubscriptionsRepository } from '../subscriptions/subscriptions.repository'
import { SubscriptionsService } from '../subscriptions/subscriptions.service'

export const investmentsRoutes = Router()
const subscriptionsService = new SubscriptionsService(createSubscriptionsRepository(db))
const service = new InvestmentsService(
  createInvestmentsRepository(db),
  (subscriptionId) => subscriptionsService.recalculateNextPaymentDate(subscriptionId)
)
const controller = new InvestmentsController(service)

investmentsRoutes.get('/settings', authMiddleware, controller.settings.bind(controller))
investmentsRoutes.put('/settings', authMiddleware, controller.setSettings.bind(controller))
investmentsRoutes.delete('/settings', authMiddleware, controller.clearSettings.bind(controller))
investmentsRoutes.get('/', authMiddleware, controller.list.bind(controller))
investmentsRoutes.post('/', authMiddleware, controller.create.bind(controller))
investmentsRoutes.get('/:id/matching-transactions', authMiddleware, controller.matchingTransactions.bind(controller))
investmentsRoutes.get('/:id', authMiddleware, controller.detail.bind(controller))
investmentsRoutes.patch('/:id', authMiddleware, controller.edit.bind(controller))
investmentsRoutes.delete('/:id', authMiddleware, controller.delete.bind(controller))
investmentsRoutes.post('/:id/operations', authMiddleware, controller.addOperation.bind(controller))
investmentsRoutes.patch('/:id/operations/:operationId', authMiddleware, controller.editOperation.bind(controller))
investmentsRoutes.delete('/:id/operations/:operationId', authMiddleware, controller.deleteOperation.bind(controller))
