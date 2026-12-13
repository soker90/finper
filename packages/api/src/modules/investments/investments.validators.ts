import Joi from 'joi'
import Boom from '@hapi/boom'

const validate = (schema: Joi.ObjectSchema, data: Record<string, unknown>) => {
  const { error, value } = schema.validate(data)
  if (error) throw Boom.badData(error.message).output
  return value
}

const investmentTypes = ['private_loan', 'deposit', 'treasury_bill', 'fund', 'other']
const operationTypes = ['contribution', 'capital_recovery', 'return_generated', 'return_collected']

export const validateInvestmentCreateParams = (data: Record<string, unknown>) => validate(Joi.object({
  name: Joi.string().trim().min(1).required(),
  type: Joi.string().valid(...investmentTypes).required(),
  startDate: Joi.number().required(),
  notes: Joi.string().allow('', null).optional()
}), data)

export const validateInvestmentEditParams = (data: Record<string, unknown>) => validate(Joi.object({
  name: Joi.string().trim().min(1).optional(),
  type: Joi.string().valid(...investmentTypes).optional(),
  startDate: Joi.number().optional(),
  notes: Joi.string().allow('', null).optional(),
  status: Joi.string().valid('completed').optional()
}).min(1), data)

export const validateInvestmentOperationParams = (data: Record<string, unknown>) => validate(Joi.object({
  type: Joi.string().valid(...operationTypes).required(),
  amount: Joi.number().positive().required(),
  date: Joi.number().required(),
  transactionId: Joi.string().min(1).when('type', { is: 'return_generated', then: Joi.forbidden(), otherwise: Joi.required() }),
  notes: Joi.string().allow('', null).optional()
}), data)

export const validateInvestmentOperationEditParams = (data: Record<string, unknown>) => validate(Joi.object({
  type: Joi.string().valid(...operationTypes).optional(),
  amount: Joi.number().positive().optional(),
  date: Joi.number().optional(),
  notes: Joi.string().allow('', null).optional()
}).min(1), data)

export const validateInvestmentSettingsParams = (data: Record<string, unknown>) => validate(Joi.object({ categoryId: Joi.string().required() }), data)
export const validateInvestmentMatchingParams = (data: Record<string, unknown>) => validate(Joi.object({ type: Joi.string().valid('contribution', 'capital_recovery', 'return_collected').required() }), data)
