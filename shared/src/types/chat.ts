import type { ChatError } from "../error-codes/SocketErrors.ts"

export type ChatSendPayload = {
	to: string,
	content: string,
}

export type ChatMessage = {
	from: string,
	to: string,
	content: string,
	timeSent: number,
}

export type ChatAck =
| {
	ok: true,
	timeSent: number,
}
| {
	ok: false,
	error: ChatError,
}
