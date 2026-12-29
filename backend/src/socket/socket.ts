
import { Server, Socket } from 'socket.io'
import type http from 'node:http'
import { connectionHandler } from './connectionHandler.ts'
import { loadSession, requireAuth } from './middleware.ts'
import { registerChat } from './services/chatService.ts'

let io: Server

export const initSocket = (server: http.Server) => {

	io = new Server(server, {
		path: '/api/socket.io',
		maxHttpBufferSize: 4 * 1024
	})

	io.use(loadSession)
	io.use(requireAuth)

	io.on('connection', (socket: Socket) => {
		connectionHandler(io, socket).catch((err) => {
			console.error('[socket] connectionHandler failed:', err)
			socket.disconnect(true)
		})
		registerChat(io, socket)
	})

}

export const getIo = () => {
	if (io == undefined)
		throw new Error('Socket server not running!')
	return io
}