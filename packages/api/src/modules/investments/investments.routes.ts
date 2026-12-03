import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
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
  keyGenerator: (req) => req.user,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Demasiadas solicitudes. Inténtalo de nuevo dentro de un minuto.' },
  store: new SQLiteRateLimitStore()
})

investmentsRoutes.get('/settings', authMiddleware, investmentsRateLimit, controller.settings.bind(controller))
investmentsRoutes.put('/settings', authMiddleware, investmentsRateLimit, controller.setSettings.bind(controller))
investmentsRoutes.get('/', authMiddleware, investmentsRateLimit, controller.list.bind(controller))
investmentsRoutes.post('/', authMiddleware, investmentsRateLimit, controller.create.bind(controller))
investmentsRoutes.get('/:id/matching-transactions', authMiddleware, investmentsRateLimit, controller.matchingTransactions.bind(controller))
investmentsRoutes.get('/:id', authMiddleware, investmentsRateLimit, controller.detail.bind(controller))
investmentsRoutes.post('/:id/operations', authMiddleware, investmentsRateLimit, controller.addOperation.bind(controller))
