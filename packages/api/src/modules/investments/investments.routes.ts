import { Router } from 'express'
import { rateLimit, ipKeyGenerator } from 'express-rate-limit'
import authMiddleware from '../../middlewares/auth.middleware'
import { SQLiteRateLimitStore } from '../../middlewares/pension-transfer-rate-limit.middleware'
import { db } from '../../db'
import { createInvestmentsRepository } from './investments.repository'
import { InvestmentsService } from './investments.service'
import { InvestmentsController } from './investments.controller'

export const investmentsRoutes = Router()
const service = new InvestmentsService(createInvestmentsRepository(db))
const controller = new InvestmentsController(service)
const investmentsRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 120,
  keyGenerator: (req) => `investments:${ipKeyGenerator(req.ip ?? '127.0.0.1')}`,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Demasiadas solicitudes. Inténtalo de nuevo dentro de un minuto.' },
  store: new SQLiteRateLimitStore()
})

investmentsRoutes.get('/settings', investmentsRateLimit, authMiddleware, controller.settings.bind(controller))
investmentsRoutes.put('/settings', investmentsRateLimit, authMiddleware, controller.setSettings.bind(controller))
investmentsRoutes.get('/', investmentsRateLimit, authMiddleware, controller.list.bind(controller))
investmentsRoutes.post('/', investmentsRateLimit, authMiddleware, controller.create.bind(controller))
investmentsRoutes.get('/:id/matching-transactions', investmentsRateLimit, authMiddleware, controller.matchingTransactions.bind(controller))
investmentsRoutes.get('/:id', investmentsRateLimit, authMiddleware, controller.detail.bind(controller))
investmentsRoutes.patch('/:id', investmentsRateLimit, authMiddleware, controller.edit.bind(controller))
investmentsRoutes.delete('/:id', investmentsRateLimit, authMiddleware, controller.delete.bind(controller))
investmentsRoutes.post('/:id/operations', investmentsRateLimit, authMiddleware, controller.addOperation.bind(controller))
investmentsRoutes.patch('/:id/operations/:operationId', investmentsRateLimit, authMiddleware, controller.editOperation.bind(controller))
investmentsRoutes.delete('/:id/operations/:operationId', investmentsRateLimit, authMiddleware, controller.deleteOperation.bind(controller))
