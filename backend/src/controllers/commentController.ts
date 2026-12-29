import type { Response } from 'express'
import type { AuthenticatedRequest } from '../types/express/Request.js'
import { idParamSchema } from '@transcendence/shared/schemas/common'
import {
    createCommentSchema,
    commentParamsSchema,
    commentQuerySchema
} from '@transcendence/shared/schemas/comment'
import {
    BadRequestError,
    ForbiddenError,
    NotFoundError
} from '../errors/HttpErrors.ts'
import {
    CommentNotFoundError,
    ForbiddenAccessCommentError
} from '../errors/commentErrors.ts'
import { PostNotFoundError } from '../errors/postErrors.ts'
import { ErrorCodes } from '@transcendence/shared/errors/error-codes'
import { formatZodErrors } from '../utils/zod.ts'
import * as commentService from '../services/commentService.ts'


const createComment = async (
    req: AuthenticatedRequest,
    res: Response
) => {

    const parsedId = idParamSchema.safeParse(req.params)

    if (!parsedId.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid UUID in route parameter',
            details: formatZodErrors(parsedId.error)
        })

    const parsedBody = createCommentSchema.safeParse(req.body)

    if (!parsedBody.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid comment content',
            details: formatZodErrors(parsedBody.error)
        })

    try {
        const comment = await commentService.createComment(
            parsedId.data.id,
            req.user.id,
            parsedBody.data.content
        )

        return res.status(201).json({
            data: comment
        })

    } catch (error) {
        if (error instanceof PostNotFoundError)
            throw new NotFoundError({ message: error.message })

        throw error;
    }
}


const getComments = async (
    req: AuthenticatedRequest,
    res: Response
) => {

    const parsedId = idParamSchema.safeParse(req.params)

    if (!parsedId.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid UUID in route parameter',
            details: formatZodErrors(parsedId.error)
        });

    const parsedQuery = commentQuerySchema.safeParse(req.query)

    if (!parsedQuery.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid comment query parameters',
            details: formatZodErrors(parsedQuery.error)
        })

    try {
        const result = await commentService.getComments(
            parsedId.data.id,
            parsedQuery.data.limit,
            parsedQuery.data.offset
        )

        return res.status(200).json(result)

    } catch (error) {
        if (error instanceof PostNotFoundError)
            throw new NotFoundError({ message: error.message })

        throw error;
    }
}


const deleteComment = async (
    req: AuthenticatedRequest,
    res: Response
) => {

    const parsedParams = commentParamsSchema.safeParse(req.params)

    if (!parsedParams.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid UUID in route parameters',
            details: formatZodErrors(parsedParams.error)
        })

    try {
        await commentService.deleteComment(
            parsedParams.data.id,
            parsedParams.data.commentId,
            req.user.id
        )

        return res.status(204).send()

    } catch (error) {
        if (error instanceof PostNotFoundError ||
            error instanceof CommentNotFoundError)
            throw new NotFoundError({ message: error.message })

        if (error instanceof ForbiddenAccessCommentError)
            throw new ForbiddenError({ message: error.message })

        throw error
    }
}

export { createComment, getComments, deleteComment }
