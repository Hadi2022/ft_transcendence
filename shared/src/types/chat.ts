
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

export type ChatAck = {
	ok: boolean,
	timeSent?: number,
	error?: string,
}
