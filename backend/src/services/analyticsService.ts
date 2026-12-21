import type { AnalyticsPeriod } from '@transcendence/shared/schemas/analytics'
import type { AnalyticsDateRange } from '../types/analytics.ts'

export const getAnalyticsDateRange = (
    period: AnalyticsPeriod,
    now: Date = new Date()
): AnalyticsDateRange => {
    const from = new Date(now)

    from.setUTCHours(0, 0, 0, 0)
    from.setUTCDate(from.getUTCDate() - (period - 1))

    return {
        from,
        to: new Date(now)
    }
}