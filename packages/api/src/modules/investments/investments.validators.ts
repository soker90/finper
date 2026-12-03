import Joi from 'joi'
import Boom from '@hapi/boom'

const validate = (schema: Joi.ObjectSchema, data: Record<string, unknown>) => {
  const { error, value } = schema.validate(data)
  if (error) throw Boom.badData(error.message).output
  return value
}

export const validateInvestmentCreateParams = (data: Record<string, unknown>) => validate(Joi.object({
  name: Joi.string().trim().min(1).required(),
  type: Joi.string().valid('private_loan', 'deposit', 'treasury_bill', 'fund', 'other').required(),
  startDate: Joi.number().required(),
  notes: Joi.string().allow('', null).optional()
}), data)

export const validateInvestmentOperationParams = (data: Record<string, unknown>) => validate(Joi.object({
  type: Joi.string().valid('contribution', 'capital_recovery', 'return_generated', 'return_collected').required(),
  amount: Joi.number().positive().required(),
  date: Joi.number().required(),
  transactionId: Joi.string().min(1).optional(),
  notes: Joi.string().allow('', null).optional()
}), data)

export const validateInvestmentSettingsParams = (data: Record<string, unknown>) => validate(Joi.object({ categoryId: Joi.string().required() }), data)
export const validateInvestmentMatchingParams = (data: Record<string, unknown>) => validate(Joi.object({ type: Joi.string().valid('contribution', 'capital_recovery', 'return_collected').required() }), data)
