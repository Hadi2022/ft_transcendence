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

const countSchema = z.number().int().nonnegative()

const activityMetricsSchema = z.object({
    postsPublished: countSchema,
    likesGiven: countSchema,
    commentsMade: countSchema,
    likesReceived: countSchema,
    commentsReceived: countSchema,
})

const socialMetricsSchema = z.object({
    followers: countSchema,
    following: countSchema,
    friends: countSchema,
})

const dailyActivitySchema = z.object({
    ...activityMetricsSchema.shape,
    date: z.iso.date(),
})

const analyticsInsightsSchema = z.object({
    averageLikesPerPost: z.number().nonnegative().nullable(),
    averageCommentsPerPost: z.number().nonnegative().nullable(),
    mostActiveDay: z.object({
        date: z.iso.date(),
        activityCount: countSchema,
    }).nullable(),
})

export const userAnalyticsSchema= z.object({
    period: z.literal([7, 30, 90]),
    from: z.iso.datetime(),
    to: z.iso.datetime(),
    timezone: z.literal('UTC'),
    metrics: z.object({
        ...activityMetricsSchema.shape,
        ...socialMetricsSchema.shape,
    }),
    activity: z.array(dailyActivitySchema),
    insights: analyticsInsightsSchema,
})

export type ActivityMetrics = z.infer<typeof activityMetricsSchema>
export type SocialMetrics = z.infer<typeof socialMetricsSchema>
export type AnalyticsMetrics = ActivityMetrics & SocialMetrics
export type DailyActivity = z.infer<typeof dailyActivitySchema>
export type AnalyticsInsights = z.infer<typeof analyticsInsightsSchema>
export type UserAnalytics = z.infer<typeof userAnalyticsSchema>
