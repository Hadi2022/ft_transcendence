import { type AnalyticsPeriod, type ActivityMetrics,
                type DailyActivity, type UserAnalytics, 
                userAnalyticsSchema} from "@transcendence/shared/schemas/analytics"
import { throwApiError } from "./api"

export type { AnalyticsPeriod, ActivityMetrics, DailyActivity, UserAnalytics }

export const ANALYTICS_PERIODS: AnalyticsPeriod[] = [7, 30, 90]
export const DEFAULT_ANALYTICS_PERIOD: AnalyticsPeriod = 30


export async function getMyAnalytics(
    period: AnalyticsPeriod,
    signal?: AbortSignal
): Promise<UserAnalytics> {
    const res = await fetch(`/api/users/me/analytics?period=${period}`, {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    const parsed = userAnalyticsSchema.safeParse(body?.data)

    if (!parsed.success)
        throw new Error("Unexpected analytics response")

    return (parsed.data)
}