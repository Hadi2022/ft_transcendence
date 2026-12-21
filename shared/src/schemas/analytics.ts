import { z } from 'zod'
import { ErrorDetails as E } from '@transcendence/shared/errors/error-details'

export const analyticsPeriodSchema = z
    .enum(['7', '30', '90'], E.INVALID_VALUE)
    .default('30')
    .transform((value) => Number(value) as 7 | 30 | 90)

export const queryParamsAnalyticsSchema = z.object({
    period: analyticsPeriodSchema,
}).strict()

export type AnalyticsPeriod = z.infer<typeof analyticsPeriodSchema>
