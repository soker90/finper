import type { Request, Response } from 'express'
import { InvestmentsController } from '../investments.controller'

describe('InvestmentsController', () => {
  const service = {
    list: jest.fn().mockReturnValue([]),
    create: jest.fn().mockReturnValue({ _id: 'investment-1' }),
    edit: jest.fn().mockReturnValue({ _id: 'investment-1' }),
    delete: jest.fn(),
    settings: jest.fn().mockReturnValue(null),
    clearSettings: jest.fn(),
    setSettings: jest.fn().mockReturnValue({ categoryId: 'category-1' }),
    matchingTransactions: jest.fn().mockReturnValue([]),
    detail: jest.fn().mockReturnValue({ _id: 'investment-1' }),
    addOperation: jest.fn().mockReturnValue({ _id: 'operation-1' }),
    editOperation: jest.fn().mockReturnValue({ _id: 'operation-1' }),
    deleteOperation: jest.fn()
  }
  const controller = new InvestmentsController(service as any)
  const response = () => ({
    send: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
    end: jest.fn()
  }) as unknown as Response
  const request = (values: Record<string, unknown> = {}) => ({
    user: 'user',
    body: {},
    params: { id: 'investment-1', operationId: 'operation-1' },
    query: { type: 'contribution' },
    ...values
  }) as unknown as Request

  beforeEach(() => jest.clearAllMocks())

  it('lists and creates investments', () => {
    const res = response()
    controller.list(request(), res)
    expect(service.list).toHaveBeenCalledWith('user')
    controller.create(request({ body: { name: 'Fondo', type: 'fund', startDate: 1 } }), res)
    expect(service.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Fondo', user: 'user' }))
    expect(res.status).toHaveBeenCalledWith(201)
  })

  it('edits and deletes investments', () => {
    const res = response()
    controller.edit(request({ body: { name: 'Nuevo nombre' } }), res)
    expect(service.edit).toHaveBeenCalledWith('investment-1', 'user', { name: 'Nuevo nombre' })
    controller.delete(request(), res)
    expect(service.delete).toHaveBeenCalledWith('investment-1', 'user')
    expect(res.status).toHaveBeenCalledWith(204)
    expect(res.end).toHaveBeenCalled()
  })

  it('gets and updates settings', () => {
    const res = response()
    controller.settings(request(), res)
    expect(service.settings).toHaveBeenCalledWith('user')
    controller.setSettings(request({ body: { categoryId: 'category-1' } }), res)
    controller.clearSettings(request(), res)
    expect(service.clearSettings).toHaveBeenCalledWith('user')
    expect(res.status).toHaveBeenCalledWith(204)
    expect(service.setSettings).toHaveBeenCalledWith('category-1', 'user')
  })

  it('lists eligible movements and returns investment details', () => {
    const res = response()
    controller.matchingTransactions(request(), res)
    expect(service.matchingTransactions).toHaveBeenCalledWith('investment-1', 'contribution', 'user')
    controller.detail(request(), res)
    expect(service.detail).toHaveBeenCalledWith('investment-1', 'user')
    service.detail.mockReturnValueOnce(null)
    expect(() => controller.detail(request(), res)).toThrow()
  })

  it('creates, edits and deletes operations', () => {
    const res = response()
    controller.addOperation(request({ body: { type: 'return_generated', amount: 10, date: 1 } }), res)
    expect(service.addOperation).toHaveBeenCalledWith(expect.objectContaining({ investmentId: 'investment-1', user: 'user' }))
    controller.editOperation(request({ body: { notes: 'Nota' } }), res)
    expect(service.editOperation).toHaveBeenCalledWith('investment-1', 'operation-1', 'user', { notes: 'Nota' })
    controller.deleteOperation(request(), res)
    expect(service.deleteOperation).toHaveBeenCalledWith('investment-1', 'operation-1', 'user')
  })
})
