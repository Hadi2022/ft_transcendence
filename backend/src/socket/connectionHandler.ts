
import type { Socket, Server } from "socket.io";
import { userRoom, sessionRoom } from "../services/socketService.ts";
import { removeRateCounter } from "./utils/rateLimit.ts";
import { syncPresence, removeUserConnection, getOnlineFriends, addUserConnection } from "./services.ts/presenceService.ts";

const isAuthenticated = (socket: Socket) => {
	if (!socket.data.user || !socket.data.session)
		return false
	return true
}

const sendOnlineList = (socket: Socket, friendsList: string[]) => {

	socket.emit('user:online-list', {
		userIds: friendsList,
	})
}

const notifyFriends = (io: Server, socket: Socket, friends: string[]) => {

	const userId = socket.data.user.id
	const friendRooms = friends.map(userRoom)
	const state = syncPresence(userId)

	if (friendRooms.length > 0 && state)
		io.to(friendRooms).emit(state, { userId })
}

export const connectionHandler = async (io: Server, socket: Socket) => {

	if (!isAuthenticated(socket)) {
		socket.disconnect(true)
		return 
	}

	const	user = socket.data.user	
	const	session = socket.data.session
	
	const expiryTimer = setTimeout(() => {
		socket.disconnect(true)
	}, session.expiresAt - Date.now())

	socket.join(userRoom(user.id))
	socket.join(sessionRoom(session.id))

	socket.on('disconnect', async () => {
		clearTimeout(expiryTimer)
		removeRateCounter(user.id)
		const connectionAmount = removeUserConnection(user.id, socket.id)
		if (connectionAmount < 1) {
			try {
				notifyFriends(io, socket, await getOnlineFriends(user.id))
			} catch (err) {
				console.error('[socket] Failed to emit user:offline', err)
			}
		}
	})

	try {
		const currentFriends = getOnlineFriends(user.id)
		if (addUserConnection(user.id, socket.id) === 1)
			notifyFriends(io, socket, await currentFriends)

		sendOnlineList(socket, await currentFriends)	
	} catch (err) {
		console.error("[socket] Failed to fetch friends")
	}
}