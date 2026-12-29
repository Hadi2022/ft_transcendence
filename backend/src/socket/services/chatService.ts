import { Server, Socket } from 'socket.io'
import { rateLimit } from '../utils/rateLimit.ts'
import { messageSchema } from '@transcendence/shared/schemas/chat'
import { chatErrors } from '@transcendence/shared/errors/socket-errors'
import { userPresent } from './presenceService.ts'
import { getFriendStatus } from '../../services/friendService.ts'
import { userRoom } from '../../services/socketService.ts'
import type { ChatAck, ChatMessage } from '@transcendence/shared/types/chat'

export const registerChat = (io: Server, socket: Socket) => {

	const user = socket.data.user

	socket.on('chat:send', async (...args) => {

		const callback =
			typeof args.at(-1) === 'function'
			? args.pop()
			: undefined

		const data = args.length === 1
			? args[0]
			: undefined

		const	ack = (reply: ChatAck) => {
			if (typeof callback === 'function')
				callback(reply)
		}

		try {
			if (rateLimit(user.id))
				return ack({ ok: false, error: chatErrors.rateLimited })

			const parsed = messageSchema.safeParse(data)

			if (!parsed.success) {
				const tooLong = parsed.error.issues.some(i => i.message === chatErrors.tooLong)
				return ack({ ok: false, error: tooLong ? chatErrors.tooLong : chatErrors.invalid })
			}
		
			const { to, content, } = parsed.data

			if (to === user.id)
				return ack({ ok: false, error: chatErrors.invalid })

			if ((await getFriendStatus(user.id, to)).status !== 'accepted')
				return ack({ ok: false, error: chatErrors.forbidden })

			if (!userPresent(to))
				return ack({ ok: false, error: chatErrors.offline })

			const	response: ChatMessage = {
				from: user.id,
				to,
				content,
				timeSent: Date.now(),
			}

			io.to(userRoom(to)).emit('chat:message', response)

			io.in(userRoom(user.id)).except(socket.id).emit('chat:message', response)

			ack({ ok: true, timeSent: response.timeSent })

		} catch (error) {
			console.error('[socket] chat:send failed', error)
			return ack({ ok: false, error: chatErrors.internalError })
		}

	})

}