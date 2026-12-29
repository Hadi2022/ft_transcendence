import type { Response } from 'express'
import type { AuthenticatedRequest } from '../types/express/Request.js'
import { queryParamsAnalyticsSchema } from '@transcendence/shared/schemas/analytics'
import { ErrorCodes } from '@transcendence/shared/errors/error-codes'
import { BadRequestError } from '../errors/HttpErrors.ts'
import { formatZodErrors } from '../utils/zod.ts'
import * as analyticsService from '../services/analyticsService.ts'

export const getUserAnalytics = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    const parsed = queryParamsAnalyticsSchema.safeParse(req.query)

    if (!parsed.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid analytics query parameters',
            details: formatZodErrors(parsed.error)
        })

    const analytics = await analyticsService.getUserAnalytics(
        req.user.id,
        parsed.data.period
    )

    return res.status(200).json({
        data: analytics
    })
}
