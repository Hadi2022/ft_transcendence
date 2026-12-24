import type { AnalyticsPeriod } from "@transcendence/shared/schemas/analytics"
import { throwApiError } from "./api"

export type { AnalyticsPeriod }

export const ANALYTICS_PERIODS: AnalyticsPeriod[] = [7, 30, 90]
export const DEFAULT_ANALYTICS_PERIOD: AnalyticsPeriod = 30

export type ActivityCounts = {
    postsPublished: number
    likesGiven: number
    commentsMade: number
    likesReceived: number
    commentsReceived: number
}

export type SocialCounts = {
    followers: number
    following: number
    friends: number
}

export type DailyActivity = ActivityCounts & {
    date: string
}

export type AnalyticsInsights = {
    averageLikesPerPost: number | null
    averageCommentsPerPost: number | null
    mostActiveDay: {
        date: string
        activityCount: number
    } | null
}

export type UserAnalytics = {
    period: AnalyticsPeriod
    from: string
    to: string
    timezone: "UTC"
    metrics: ActivityCounts & SocialCounts
    activity: DailyActivity[]
    insights: AnalyticsInsights
}

function isUserAnalytics(value: unknown): value is UserAnalytics {
    if (typeof value !== "object" || value === null)
        return (false)

    const data = value as Record<string, unknown>

    return (typeof data.metrics === "object" && data.metrics !== null
            && Array.isArray(data.activity)
            && typeof data.insights === "object" && data.insights !== null
    )

}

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

    if (!isUserAnalytics(body?.data))
        throw new Error("Unexpected analytics response")

    return (body.data)
}