import { Prisma } from '@prisma/client'
import { prisma } from '../db/prisma/prisma.ts'
import type { 
    SocialMetrics, 
    AnalyticsDateRange, 
    DailyActivity, 
    AnalyticsRepositoryResult
} from '../types/analytics.ts'

const getFollowMetrics = async (
    tx: Prisma.TransactionClient,
    userId: string
): Promise<Pick<SocialMetrics, 'followers' | 'following'>> => {
    const followers = await tx.follow_up.count({
        where: {
            continuedId: userId
        }
    })

    const following = await tx.follow_up.count({
        where: {
            followerId: userId
        }
    })

    return {
        followers,
        following
    }
}

const countFriends = async (
    tx: Prisma.TransactionClient,
    userId: string
): Promise<number> => {
    return tx.user.count({
        where: {
            id: {
                not: userId
            },
            OR: [
                {
                    friendRequestsSent: {
                        some: {
                            receiverId: userId,
                            status: 'accepted'
                        }
                    }
                },
                {
                    friendRequestsReceived: {
                        some: {
                            senderId: userId,
                            status: 'accepted'
                        }
                    }
                }
            ]
        }
    })
}

const getSocialMetrics = async (
    tx: Prisma.TransactionClient,
    userId: string
): Promise<SocialMetrics> => {
    const { followers, following } = await getFollowMetrics(tx, userId)
    const friends = await countFriends(tx, userId)

    return {
        followers,
        following,
        friends
    }
}

// Prisma groupBy cannot group timestamps by UTC calendar day.
// Aggregate activity in PostgreSQL to avoid loading individual records.
const getDailyActivity = async (
    tx: Prisma.TransactionClient,
    userId: string,
    range: AnalyticsDateRange
): Promise<DailyActivity[]> => {
    const { from, to } = range

    return tx.$queryRaw<DailyActivity[]>`
        WITH activity AS (
            SELECT
                (p.created_at AT TIME ZONE 'UTC')::date AS day,
                'postsPublished' AS metric
            FROM posts p
            WHERE p.user_id = ${userId}::uuid
                AND p.created_at >= ${from}
                AND p.created_at < ${to}

            UNION ALL

            SELECT
                (pl.created_at AT TIME ZONE 'UTC')::date AS day,
                'likesGiven' AS metric
            FROM post_likes pl
            WHERE pl.user_id = ${userId}::uuid
                AND pl.created_at >= ${from}
                AND pl.created_at < ${to}

            UNION ALL

            SELECT
                (c.created_at AT TIME ZONE 'UTC')::date AS day,
                'commentsMade' AS metric
            FROM comments c
            WHERE c.user_id = ${userId}::uuid
                AND c.created_at >= ${from}
                AND c.created_at < ${to}

            UNION ALL

            SELECT
                (pl.created_at AT TIME ZONE 'UTC')::date AS day,
                'likesReceived' AS metric
            FROM post_likes pl
            INNER JOIN posts p ON p.id = pl.post_id
            WHERE p.user_id = ${userId}::uuid
                AND pl.user_id <> ${userId}::uuid
                AND pl.created_at >= ${from}
                AND pl.created_at < ${to}

            UNION ALL

            SELECT
                (c.created_at AT TIME ZONE 'UTC')::date AS day,
                'commentsReceived' AS metric
            FROM comments c
            INNER JOIN posts p ON p.id = c.post_id
            WHERE p.user_id = ${userId}::uuid
                AND c.user_id <> ${userId}::uuid
                AND c.created_at >= ${from}
                AND c.created_at < ${to}
        )
        SELECT
            TO_CHAR(day, 'YYYY-MM-DD') AS "date",
            COUNT(*) FILTER (
                WHERE metric = 'postsPublished'
            )::int AS "postsPublished",
            COUNT(*) FILTER (
                WHERE metric = 'likesGiven'
            )::int AS "likesGiven",
            COUNT(*) FILTER (
                WHERE metric = 'commentsMade'
            )::int AS "commentsMade",
            COUNT(*) FILTER (
                WHERE metric = 'likesReceived'
            )::int AS "likesReceived",
            COUNT(*) FILTER (
                WHERE metric = 'commentsReceived'
            )::int AS "commentsReceived"
        FROM activity
        GROUP BY day
        ORDER BY day ASC
    `
}

const getPeriodPostInteractions = async (
    tx: Prisma.TransactionClient,
    userId: string,
    range: AnalyticsDateRange
): Promise<Pick<
    AnalyticsRepositoryResult,
    'likesOnPeriodPosts' | 'commentsOnPeriodPosts'
>> => {
    const { from, to } = range

    const postFilter: Prisma.PostWhereInput = {
        userId,
        createdAt: {
            gte: from,
            lt: to
        }
    }

    const likesOnPeriodPosts = await tx.postLike.count({
        where: {
            userId: {
                not: userId
            },
            post: postFilter
        }
    })

    const commentsOnPeriodPosts = await tx.comment.count({
        where: {
            userId: {
                not: userId
            },
            post: postFilter
        }
    })

    return {
        likesOnPeriodPosts,
        commentsOnPeriodPosts
    }
}

export const getUserAnalytics = async (
    userId: string,
    range: AnalyticsDateRange
): Promise<AnalyticsRepositoryResult> => {
    return prisma.$transaction(async (tx) => {
        const socialMetrics = await getSocialMetrics(tx, userId)

        const activity = await getDailyActivity(tx, userId, range)

        const {
            likesOnPeriodPosts,
            commentsOnPeriodPosts
        } = await getPeriodPostInteractions(tx, userId, range)

        return {
            activity,
            socialMetrics,
            likesOnPeriodPosts,
            commentsOnPeriodPosts
        }
    }, {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead
    })
}