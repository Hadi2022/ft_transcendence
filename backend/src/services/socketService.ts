
import { getOnlineFriends } from '../socket/services/presenceService.ts'
import { getIo } from '../socket/socket.ts'

export const userRoom = (userId: string) => `user:${userId}`
export const sessionRoom = (sessionId: string) => `session:${sessionId}`

export const disconnectSession = (sessionId: string) =>
	getIo().in(sessionRoom(sessionId)).disconnectSockets(true)

export const disconnectUser = (userId: string) =>
	getIo().in(userRoom(userId)).disconnectSockets(true)

export const emitToUser = (userId: string, event: string, payload: unknown) =>
	getIo().to(userRoom(userId)).emit(event, payload)

const pending = new Map<string, Promise<void>>()

export const updateOnlineList = (userId: string) => {
	const prev = pending.get(userId) ?? Promise.resolve()
	const next = prev
		.catch(() => {})
		.then(async () => {
			emitToUser(userId, 'user:online-list', {
				userIds: await getOnlineFriends(userId)
			})
		})
	pending.set(userId, next)
	next.finally(() => {
		if (pending.get(userId) === next)
			pending.delete(userId)
	}).catch(() => {})
	return next
}