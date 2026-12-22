import type { AnalyticsPeriod } from '@transcendence/shared/schemas/analytics'

export type AnalyticsDateRange = {
    from: Date
    to: Date
}

export type ActivityMetrics = {
    postsPublished: number
    likesGiven: number
    commentsMade: number
    likesReceived: number
    commentsReceived: number
}

export type SocialMetrics = {
    followers: number
    following: number
    friends: number
}

export type AnalyticsMetrics = ActivityMetrics & SocialMetrics

export type DailyActivity = ActivityMetrics & {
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

export type AnalyticsRepositoryResult = {
    activity: DailyActivity[]
    socialMetrics: SocialMetrics
    likesOnPeriodPosts: number
    commentsOnPeriodPosts: number
}

export type UserAnalytics = {
    period: AnalyticsPeriod
    from: string
    to: string
    timezone: 'UTC'
    metrics: AnalyticsMetrics
    activity: DailyActivity[]
    insights: AnalyticsInsights
}
