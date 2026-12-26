
import { findManyAcceptedById } from "../../repositories/friendRepository.ts";

const	connectedUsers = new Map<string, Set<string>>()
const	announcedOnline = new Set<string>()

export const getOnlineFriends = async (userId: string) => {

    const relations = await findManyAcceptedById(userId)

    const friendsList = relations.map((x): string => {
        if (x.receiverId != userId)
            return x.receiverId
        return x.senderId
    })

    return friendsList.filter((x) => connectedUsers.has(x))

}

export const removeUserConnection = (userId: string, socketId: string): number => {

    const	userSockets = connectedUsers.get(userId)
    if (!userSockets)
        return 0

    userSockets.delete(socketId)

    const userSocketAmount = userSockets.size

    if (userSocketAmount < 1) {
        connectedUsers.delete(userId)
    }

    return userSocketAmount
}

export const	addUserConnection = (userId: string, socketId: string): number => {

    const userSockets = connectedUsers.get(userId)

    if (!userSockets) {
        const	newUserSockets = new Set([socketId])
        connectedUsers.set(userId, newUserSockets)
        return 1
    }

    userSockets.add(socketId)

    return userSockets.size
}

export const syncPresence = (userId: string): string | null => {

    const online = connectedUsers.has(userId)

    if (online === announcedOnline.has(userId))
        return null

    if (online)
        announcedOnline.add(userId)
    else
        announcedOnline.delete(userId)

    return online ? 'user:online' : 'user:offline'

}

export const userPresent = (userId: string) => connectedUsers.has(userId)

export const getUserSockets = (userId: string) => connectedUsers.get(userId)