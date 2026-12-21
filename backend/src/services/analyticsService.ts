import type { AnalyticsPeriod } from '@transcendence/shared/schemas/analytics'
import type { 
    AnalyticsDateRange,
    DailyActivity,
    ActivityMetrics,
    AnalyticsInsights,
    AnalyticsRepositoryResult,
    UserAnalytics
} from '../types/analytics.ts'
import * as analyticsRepository from '../repositories/analyticsRepository.ts'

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

const buildDailyActivity = (
    activity: DailyActivity[],
    range: AnalyticsDateRange,
    period: AnalyticsPeriod
): DailyActivity[] => {
    const activityByDate = new Map(
        activity.map(day => [day.date, day])
    )

    const result: DailyActivity[] = []
    const currentDate = new Date(range.from)

    for (let i = 0; i < period; i++) {
        const date = currentDate.toISOString().slice(0, 10)

        result.push(
            activityByDate.get(date) ?? {
                date,
                postsPublished: 0,
                likesGiven: 0,
                commentsMade: 0,
                likesReceived: 0,
                commentsReceived: 0
            }
        )

        currentDate.setUTCDate(currentDate.getUTCDate() + 1)
    }

    return result
}

const calculateActivityMetrics = (
    activity: DailyActivity[]
): ActivityMetrics => {
    return activity.reduce<ActivityMetrics>((totals, day) => {
        totals.postsPublished += day.postsPublished
        totals.likesGiven += day.likesGiven
        totals.commentsMade += day.commentsMade
        totals.likesReceived += day.likesReceived
        totals.commentsReceived += day.commentsReceived

        return totals
    }, {
        postsPublished: 0,
        likesGiven: 0,
        commentsMade: 0,
        likesReceived: 0,
        commentsReceived: 0
    })
}

const getMostActiveDay = (
    activity: DailyActivity[]
): AnalyticsInsights['mostActiveDay'] => {
    let mostActiveDay: AnalyticsInsights['mostActiveDay'] = null

    for (const day of activity) {
        const activityCount =
            day.postsPublished +
            day.likesGiven +
            day.commentsMade

        if (activityCount === 0)
            continue

        if (
            !mostActiveDay ||
            activityCount > mostActiveDay.activityCount ||
            (
                activityCount === mostActiveDay.activityCount &&
                day.date > mostActiveDay.date
            )
        ) {
            mostActiveDay = {
                date: day.date,
                activityCount
            }
        }
    }

    return mostActiveDay
}

const calculateAveragePerPost = (
    interactions: number,
    postsPublished: number
): number | null => {
    if (postsPublished === 0)
        return null

    return Math.round((interactions * 100) / postsPublished) / 100
}

const calculateInsights = (
    activity: DailyActivity[],
    postsPublished: number,
    interactions: Pick<
        AnalyticsRepositoryResult,
        'likesOnPeriodPosts' | 'commentsOnPeriodPosts'
    >
): AnalyticsInsights => {
    return {
        averageLikesPerPost: calculateAveragePerPost(
            interactions.likesOnPeriodPosts,
            postsPublished
        ),
        averageCommentsPerPost: calculateAveragePerPost(
            interactions.commentsOnPeriodPosts,
            postsPublished
        ),
        mostActiveDay: getMostActiveDay(activity)
    }
}

export const getUserAnalytics = async (
    userId: string,
    period: AnalyticsPeriod
): Promise<UserAnalytics> => {
    const range = getAnalyticsDateRange(period)

    const result = await analyticsRepository.getUserAnalytics(
        userId,
        range
    )

    const activity = buildDailyActivity(
        result.activity,
        range,
        period
    )

    const activityMetrics = calculateActivityMetrics(activity)

    const insights = calculateInsights(
        activity,
        activityMetrics.postsPublished,
        result
    )

    return {
        period,
        from: range.from.toISOString(),
        to: range.to.toISOString(),
        timezone: 'UTC',
        metrics: {
            ...activityMetrics,
            ...result.socialMetrics
        },
        activity,
        insights
    }
}
