
export const chatErrors = {
    invalid: 'invalid',
	tooLong: 'too_long',
	forbidden: 'forbidden',
	offline: 'offline',
	rateLimited: 'rate_limited',
	internalError: 'internal_error',
} as const

export type ChatError = typeof chatErrors[keyof typeof chatErrors];