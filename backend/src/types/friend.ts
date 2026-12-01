
export type FriendshipStatus = 'pending' | 'accepted'

export type FriendshipInfoStatus = 'none' |
	'pending_sent' |
	'pending_received' |
	'accepted'

export type FriendshipInfo = {
	status: FriendshipInfoStatus
	friendshipId: string | null
}

export interface FriendRelation {
	senderId: string,
	receiverId: string,
}

export type Friend = {
	id: string,
	senderId: string,
	receiverId: string,
	status: FriendshipStatus,
	createdAt: Date,
}