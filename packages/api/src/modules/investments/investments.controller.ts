import Boom from '@hapi/boom'
import type { Request, Response } from 'express'
import { InvestmentsService } from './investments.service'
import { validateInvestmentCreateParams, validateInvestmentEditParams, validateInvestmentOperationParams, validateInvestmentOperationEditParams, validateInvestmentSettingsParams, validateInvestmentMatchingParams } from './investments.validators'

export class InvestmentsController {
  constructor (private service: InvestmentsService) {}

  public list (_req: Request, res: Response): void {
    res.send(this.service.list(_req.user))
  }

  public create (req: Request, res: Response): void {
    const params = validateInvestmentCreateParams(req.body)
    res.status(201).send(this.service.create({ ...params, user: req.user }))
  }

  public edit (req: Request, res: Response): void {
    const params = validateInvestmentEditParams(req.body)
    res.send(this.service.edit(req.params.id, req.user, params))
  }

  public delete (req: Request, res: Response): void {
    this.service.delete(req.params.id, req.user)
    res.status(204).end()
  }

  public settings (req: Request, res: Response): void {
    res.send(this.service.settings(req.user) ?? null)
  }

  public clearSettings (req: Request, res: Response): void {
    this.service.clearSettings(req.user)
    res.status(204).end()
  }

  public setSettings (req: Request, res: Response): void {
    const { categoryId } = validateInvestmentSettingsParams(req.body)
    res.send(this.service.setSettings(categoryId, req.user))
  }

  public matchingTransactions (req: Request, res: Response): void {
    const { type } = validateInvestmentMatchingParams({ type: req.query.type })
    res.send(this.service.matchingTransactions(req.params.id, type, req.user))
  }

  public detail (req: Request, res: Response): void {
    const result = this.service.detail(req.params.id, req.user)
    if (!result) throw Boom.notFound('Inversión no encontrada').output
    res.send(result)
  }

  public addOperation (req: Request, res: Response): void {
    const params = validateInvestmentOperationParams(req.body)
    res.status(201).send(this.service.addOperation({ ...params, investmentId: req.params.id, user: req.user }))
  }

  public editOperation (req: Request, res: Response): void {
    const params = validateInvestmentOperationEditParams(req.body)
    res.send(this.service.editOperation(req.params.id, req.params.operationId, req.user, params))
  }

  public deleteOperation (req: Request, res: Response): void {
    this.service.deleteOperation(req.params.id, req.params.operationId, req.user)
    res.status(204).end()
  }
}
