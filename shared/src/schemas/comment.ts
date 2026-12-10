import { z } from 'zod'
import { ErrorDetails as E } from '@transcendence/shared/errors/error-details'
import { queryParamsPaginationSchema } from './common.ts'

export const commentContentField = z
    .string()
    .trim()
    .min(1, E.INVALID_VALUE)
    .refine(
        (content) => Array.from(content).length <= 500,
        E.INVALID_VALUE
    )
    .refine(
        (content) => !/[\u0000\uD800-\uDFFF]/u.test(content),
        E.INVALID_VALUE
    )

export const createCommentSchema = z.object({
    content: commentContentField
}).strict()

export const commentParamsSchema = z.object({
    id: z.uuid(E.INVALID_UUID),
    commentId: z.uuid(E.INVALID_UUID)
}).strict()

export const commentQuerySchema = queryParamsPaginationSchema

export type CreateCommentInput = z.infer<typeof createCommentSchema>
