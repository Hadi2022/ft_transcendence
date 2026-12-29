
export type ChatSendPayload = {
	to: string,
	content: string,
}

export type ChatMessage = {
	from: string,
	to: string,
	content: string,
	timeSent: Number,
}

export type ChatAck = {
	ok: boolean,
	timeSent?: Number,
	error?: string,
}
