
import { GenericConstraintError, RecordNotFoundError, UniqueConstraintError } from '../errors/RepositoryErrors.ts'
import * as friendRepository from '../repositories/friendRepository.ts'
import * as userRepository from '../repositories/userRepository.ts'
import type { Friend, FriendRelation, ListFriendsResult, FriendshipInfo } from '../types/friend.ts'

import { AlreadyFriendsError, FriendSelfError, FriendRequestExistsError, FriendNotFoundError } from '../errors/friendErrors.ts'
import { UserNotFoundError } from '../errors/userErrors.ts'
import { updateOnlineList } from './socketService.ts'

export const openOrAcceptFriendRequest = async (
    relation: FriendRelation
): Promise<Friend> => {

    if (await userRepository.findById(relation.receiverId) == null)
        throw new UserNotFoundError('User not found')

    if (relation.receiverId == relation.senderId)
        throw new FriendSelfError('Cannot friend yourself')

    const existingRequest = await friendRepository.findBidirectional(relation)

    if (existingRequest)
        return await resolveExistingRequest(existingRequest, relation)

    try {
        return await friendRepository.create(relation)

    } catch (error) {

        if (error instanceof UniqueConstraintError) {

            const concurrentRequest =
                await friendRepository.findBidirectional(relation)

            if (concurrentRequest)
                return await resolveExistingRequest(
                    concurrentRequest,
                    relation
                )

            throw new FriendRequestExistsError(
                'Friend request already open'
            )
        }

        if (error instanceof GenericConstraintError)
            throw new FriendRequestExistsError('Friend request already open')

        throw error
    }
}

export const declineFriendRequest = async (
    requestId: string,
    receiverId: string
): Promise<boolean> => {
    return friendRepository.deletePendingReceivedRequest(
        requestId,
        receiverId
    )
}

export const listPendingByRecipient = async (id: string) => {

    const list = await friendRepository.findManyPendingByReceiver(id)

    return list

}

export const acceptFriendRequest = async (
    requestId: string,
    receiverId: string
): Promise<Friend | null> => {

    const request = await friendRepository.acceptPendingReceivedRequest(
        requestId,
        receiverId
    )

	if (!request)
		return request

	try {
		await updateOnlineList(request.senderId)
        await updateOnlineList(request.receiverId)
	} catch (err) {
		console.log('Error:', err)
	}

	return request
}

const resolveExistingRequest = async (
    existingRequest: Friend,
    relation: FriendRelation
): Promise<Friend> => {

    if (existingRequest.status === 'accepted')
        throw new AlreadyFriendsError('Already friends')

    if (existingRequest.senderId === relation.receiverId) {

        const accepted = await acceptFriendRequest(
            existingRequest.id,
            relation.senderId
        )

        if (accepted)
            return accepted

        throw new FriendRequestExistsError(
            'Friend request is no longer pending'
        )
    }

    throw new FriendRequestExistsError('Friend request already open')
}

export const getFriends = async (
    userId: string, params: { limit: number, offset: number }): 
    Promise<ListFriendsResult> => {

        return await friendRepository.getFriends(userId, params);
}

export const getFriendStatus = async (userIdA: string, userIdB: string) => {

	const friendshipInfo: FriendshipInfo = {
		status: 'none',
		friendshipId: null
	}
	
	if (userIdA === userIdB)
		return friendshipInfo

	const relation = await friendRepository.findBidirectional({
		senderId: userIdA, 
		receiverId: userIdB
	})

	if (!relation)
		return friendshipInfo

	friendshipInfo.friendshipId = relation.id

	if (relation.status === 'accepted')
		friendshipInfo.status = 'accepted'
	else if (relation.status === 'pending')
		friendshipInfo.status = relation.senderId === userIdA ? 'pending_sent' : 'pending_received'

	return friendshipInfo
}

export const deleteFriendById = async (friendshipId: string, userId: string) => {

	try {
	    const request = await friendRepository.deleteFriendById(friendshipId, userId);

        try {
	    	await updateOnlineList(request.senderId)
    		await updateOnlineList(request.receiverId)
        } catch (error) {
            console.log('Error:', error)
        }

		return request
	} catch (error) {
		if (error instanceof RecordNotFoundError)
			throw new FriendNotFoundError('friend not found')
        throw error
	}
}
