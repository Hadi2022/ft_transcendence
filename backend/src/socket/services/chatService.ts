import { Server, Socket } from 'socket.io'
import { rateLimit } from '../utils/rateLimit.ts'
import { messageSchema } from '@transcendence/shared/schemas/chat'
import { chatErrors } from '@transcendence/shared/errors/socket-errors'
import { userPresent } from './presenceService.ts'
import { getFriendStatus } from '../../services/friendService.ts'
import { userRoom } from '../../services/socketService.ts'

export const registerChat = (io: Server, socket: Socket) => {

	const user = socket.data.user

	socket.on('chat:send', async (data, callback) => {
		const	ack = (reply: unknown) => {
			if (typeof callback === 'function')
				callback(reply)
		}

		if (rateLimit(user.id))
			return ack({ ok: false, error: chatErrors.rateLimited })

		const parsed = messageSchema.safeParse(data)

		if (!parsed.success)
			return ack({ ok: false, error: parsed.error })

		const { to, content, } = parsed.data

		try {
			if ((await getFriendStatus(user.id, to)).status !== 'accepted')
				return ack({ ok: false, error: chatErrors.forbidden })
		} catch (error) {
			return ack({ ok: false, error: chatErrors.internalError })
		}

		if (!userPresent(to))
			return ack({ ok: false, error: chatErrors.offline })

		const	response = {
			from: user.id,
			to,
			timeSent: Date.now(),
			content
		}

		io.to(userRoom(to)).emit('chat:message', response)

		io.in(userRoom(user.id)).except(socket.id).emit('chat:message', response)

		ack({ ok: true, timeSent: response.timeSent })
	})

}