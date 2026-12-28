const userRequests = new Map<string, {
	count: number
	resetAt: number
}>()

const limitPerTimeout = 10
const timeoutAmountMs = 5000

setInterval(() => {

	const now = Date.now()

	for (const [id, value] of userRequests) {
		if (value.resetAt <= now)
			userRequests.delete(id)
	}

}, 60_000).unref()

export const rateLimit = (userId: string): boolean => {
	const now = Date.now()
	const user = userRequests.get(userId)

	if (!user || now >= user.resetAt) {
		userRequests.set(userId, {
			count: 1,
			resetAt: now + timeoutAmountMs
		})

		return false
	}

	if (user.count >= limitPerTimeout) {
		return true
	}

	user.count++

	return false
}
