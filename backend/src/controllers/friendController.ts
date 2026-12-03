
import type { Response } from 'express'
import { listPendingByRecipient, openOrAcceptFriendRequest, declineFriendRequest, acceptFriendRequest, getFriends as getFriendsFromService, deleteFriendById} from '../services/friendService.ts'
import type { AuthenticatedRequest } from '../types/express/Request.js'
import { openFriendRequestSchema, acceptFriendRequestSchema } from '@transcendence/shared/schemas/friend'
import { formatZodErrors } from '../utils/zod.ts'
import { BadRequestError, ConflictError, InternalError, NotFoundError } from '../errors/HttpErrors.ts'
import { AlreadyFriendsError, FriendError, FriendNotFoundError, FriendRequestExistsError, FriendSelfError } from '../errors/friendErrors.ts'
import { UserNotFoundError } from '../errors/userErrors.ts'
import { idParamSchema, queryParamsPaginationSchema, } from '@transcendence/shared/schemas/common'
import { ErrorCodes } from '@transcendence/shared/errors/error-codes'
import { ErrorDetails } from '@transcendence/shared/errors/error-details'

export const openFriendRequest = async (req: AuthenticatedRequest, res: Response) => {

    const parsed = openFriendRequestSchema.safeParse(req.body)

    if (parsed.error) {
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: "Input contains invalid fields",
            details: formatZodErrors(parsed.error),
        })
    }

    let friendRequest

    try {
        friendRequest = await openOrAcceptFriendRequest({ senderId: req.user.id, ...parsed.data })
    } catch (error) {
        if (error instanceof FriendSelfError)
            throw new BadRequestError({
                message: error.message,
                code: ErrorCodes.VALIDATION_ERROR,
                details: { receiverId: ErrorDetails.CANNOT_TARGET_SELF }
            })

        if (error instanceof AlreadyFriendsError)
            throw new ConflictError({
                message: error.message,
                code: ErrorCodes.ALREADY_FRIENDS
            })

        if (error instanceof FriendRequestExistsError)
            throw new ConflictError({ message: error.message })

        if (error instanceof UserNotFoundError)
            throw new NotFoundError()

        throw error
    }

    let code

    if (friendRequest?.status == 'accepted')
        code = 200
    else if (friendRequest?.status == 'pending')
        code = 201
    else
        throw new InternalError()

    res.status(code).json({
        data: friendRequest
    })
}

export const deleteFriendRequest = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    const parsed = idParamSchema.safeParse(req.params)

    if (!parsed.success) {
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid UUID in route parameter',
            details: formatZodErrors(parsed.error),
        })
    }

    const deleted = await declineFriendRequest(
        parsed.data.id,
        req.user.id
    )

    if (!deleted) {
        throw new NotFoundError({
            message: 'Friend request could not be found'
        })
    }

    res.status(204).end()
}

export const getFriendRequests = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    const friendRequests = await listPendingByRecipient(req.user.id)

    res.status(200).json({
        data: friendRequests
    })
}

export const patchFriendRequest = async (
    req: AuthenticatedRequest,
    res: Response
) => {
    const parsedId = idParamSchema.safeParse(req.params)

    if (!parsedId.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid UUID in route parameter',
            details: formatZodErrors(parsedId.error),
        })

    const parsedBody = acceptFriendRequestSchema.safeParse(req.body)

    if (!parsedBody.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid friend request status',
            details: formatZodErrors(parsedBody.error),
        })

    const friendRequest = await acceptFriendRequest(
        parsedId.data.id,
        req.user.id
    )

    if (!friendRequest)
        throw new NotFoundError({
            message: 'Pending friend request could not be found'
        })

    res.status(200).json({ data: friendRequest })
}


export const getFriends = async (req: AuthenticatedRequest, res: Response) => {

    const parsed = queryParamsPaginationSchema.safeParse(req.query)
    if (!parsed.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid friend query parameters',
            details: formatZodErrors(parsed.error),
        })
    const { data, pagination } = await getFriendsFromService(req.user.id, parsed.data)
    return res.status(200).json({ data, pagination })

}

export const deleteFriend = async (req: AuthenticatedRequest, res: Response) => {
    const parsedId = idParamSchema.safeParse(req.params)

    if (!parsedId.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Invalid UUID in route parameter',
            details: formatZodErrors(parsedId.error),
        })


    try {
        await deleteFriendById(parsedId.data.id, req.user.id)    
    } catch (err) {
        if (err instanceof FriendNotFoundError)
            throw new NotFoundError({
                message: 'Friendship not found'
            })
        throw err
    }

    res.status(204).send()
}