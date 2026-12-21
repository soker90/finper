import type { Request, Response, NextFunction } from 'express'
import { WealthService } from './wealth.service'

export class WealthController {
  constructor (private readonly service: WealthService) {}

  public current = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.send(await this.service.getCurrent(req.user))
    } catch (error) {
      next(error)
    }
  }

  public history = (req: Request, res: Response): void => {
    res.send(this.service.getHistory(req.user))
  }
}
