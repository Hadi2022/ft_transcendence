import { throwApiError } from "./api"
import type { UserProfile } from "./auth"

export type Friend = {
    friendshipId: string
    user: UserProfile
}

export type FriendsListResponse = {
    data: Friend[]
    pagination: {
        total: number
    }
}

export async function getFriends(
    { limit, offset }: { limit: number, offset: number },
    signal?: AbortSignal
): Promise<FriendsListResponse> {
    const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset)
    })

    const res = await fetch(`/api/friends?${params.toString()}`, {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    return await res.json()
}

export async function removeFriend(friendshipId: string): Promise<void> {
    const res = await fetch(`/api/friends/${encodeURIComponent(friendshipId)}`, {
        method: "DELETE",
        credentials: "include"
    })

    if (!res.ok) await throwApiError(res)
}