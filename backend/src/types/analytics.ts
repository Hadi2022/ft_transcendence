import type { DailyActivity, SocialMetrics } from '@transcendence/shared/schemas/analytics'

export type {
    ActivityMetrics,
    SocialMetrics,
    AnalyticsMetrics,
    DailyActivity,
    AnalyticsInsights,
    UserAnalytics
} from '@transcendence/shared/schemas/analytics'

export type AnalyticsDateRange = {
    from: Date
    to: Date
}

export type AnalyticsRepositoryResult = {
    activity: DailyActivity[]
    socialMetrics: SocialMetrics
    likesOnPeriodPosts: number
    commentsOnPeriodPosts: number
}