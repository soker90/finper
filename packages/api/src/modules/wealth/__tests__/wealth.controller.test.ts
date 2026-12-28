import { WealthController } from '../wealth.controller'

describe('WealthController', () => {
  const service = {
    getCurrent: jest.fn(),
    getHistory: jest.fn()
  }
  const controller = new WealthController(service as any)
  const response = {
    send: jest.fn()
  }
  const next = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns the current snapshot', async () => {
    const snapshot = { id: 'snapshot-1', netWorth: 1000 }
    service.getCurrent.mockResolvedValue(snapshot)

    await controller.current({ user: 'eduardo' } as any, response as any, next)

    expect(service.getCurrent).toHaveBeenCalledWith('eduardo')
    expect(response.send).toHaveBeenCalledWith(snapshot)
    expect(next).not.toHaveBeenCalled()
  })

  it('forwards current snapshot errors to the error middleware', async () => {
    const error = new Error('Unable to capture wealth')
    service.getCurrent.mockRejectedValue(error)

    await controller.current({ user: 'eduardo' } as any, response as any, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(response.send).not.toHaveBeenCalled()
  })

  it('returns the snapshot history', () => {
    const history = [{ id: 'snapshot-1' }]
    service.getHistory.mockReturnValue(history)

    controller.history({ user: 'eduardo' } as any, response as any)

    expect(service.getHistory).toHaveBeenCalledWith('eduardo')
    expect(response.send).toHaveBeenCalledWith(history)
  })
})
