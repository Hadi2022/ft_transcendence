import { throwApiError } from "./api"
import type { UserProfile } from "./auth"

export type FriendshipStatus =
    | "none"
    | "pending_sent"
    | "pending_received"
    | "accepted"

export type FriendInfo = {
    status: FriendshipStatus
    friendshipId: string | null
}

type FriendInfoResponse = {
    data: FriendInfo
}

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

export async function getFriendInfo(
    userId: string,
    signal?: AbortSignal
): Promise<FriendInfo> {
    const res = await fetch(
        `/api/users/${encodeURIComponent(userId)}/friend-info`,
        {
            credentials: "include",
            signal
        }
    )

    if (!res.ok) await throwApiError(res)

    const response: FriendInfoResponse = await res.json()

    return response.data
}

export async function sendFriendRequest(
    userId: string
): Promise<void> {
    const res = await fetch("/api/friend-requests", {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            receiverId: userId
        })
    })

    if (!res.ok) await throwApiError(res)
}

export async function acceptFriendRequest(
    friendshipId: string
): Promise<void> {
    const res = await fetch(
        `/api/friend-requests/${encodeURIComponent(friendshipId)}`,
        {
            method: "PATCH",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                status: "accepted"
            })
        }
    )

    if (!res.ok) await throwApiError(res)
}

export async function declineFriendRequest(
    friendshipId: string
): Promise<void> {
    const res = await fetch(
        `/api/friend-requests/${encodeURIComponent(friendshipId)}`,
        {
            method: "DELETE",
            credentials: "include"
        }
    )

    if (!res.ok) await throwApiError(res)
}

export type FriendRequest = {
    id: string
    senderId: string
    receiverId: string
    status: "pending"
    createdAt: string
    sender:UserProfile
}

type FriendRequestsResponse = {
    data: FriendRequest[]
}

export async function getFriendRequests(
    signal?: AbortSignal
): Promise<FriendRequest[]> {
    const res = await fetch("/api/friend-requests", {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    const response: FriendRequestsResponse = await res.json()

    return response.data
}