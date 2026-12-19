import { throwApiError } from "./api"
import type { UserProfile } from "./auth"
import type { SortOrder } from "./posts"
import { getResponseData, uploadWithProgress, type UploadProgress } from "./upload"

export type FollowInfo = {
    followersCount: number
    followingCount: number
    isFollowing: boolean | null
}

export type Follow = {
    followerId: string
    followingId: string
    createdAt: string
}

export async function getUserByUsername(username: string, signal?: AbortSignal) : Promise<UserProfile> {
    const res = await fetch(`/api/users/by-username/${encodeURIComponent(username)}`, {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    return (body.data)
}

export type UpdateProfileData = {
    name?: string | null
    biography?: string | null
}

export async function updateCurrentUser(data: UpdateProfileData): Promise<UserProfile> {
    const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    return (body.data)
}

function parseAvatarUrl(body: unknown): string | null {
    const avatarUrl = getResponseData(body)?.avatarUrl
    return typeof avatarUrl === "string" ? avatarUrl : null
}

export async function uploadAvatar(file: File, signal?: AbortSignal, onProgress?: (progress: UploadProgress) => void): Promise<string> {
    const formData = new FormData()
    formData.append("avatar", file)

    return uploadWithProgress({
        method:"PUT",
        url: "/api/users/me/avatar",
        body: formData,
        signal,
        onProgress,
        parseResponse: parseAvatarUrl
    })
}

export async function removeAvatar(signal?: AbortSignal): Promise<void> {
    const res = await fetch("/api/users/me/avatar", {
        method: "DELETE",
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)
}

export async function getFollowInfo(
    userId: string,
    signal?: AbortSignal
): Promise<FollowInfo> {
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}/follow-info`, {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    return (body.data)
}

export async function followUser(userId: string): Promise<Follow> {
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}/followers`, {
        method: "POST",
        credentials: "include"
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    return (body.data)
}

export async function unfollowUser(userId: string): Promise<void> {
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}/followers`, {
        method: "DELETE",
        credentials: "include"
    })

    if (!res.ok) await throwApiError(res)
}

export type FollowListType = "followers" | "following"

export type UserListResponse = {
    data: UserProfile[]
    pagination: {
        total: number
    }
}

export async function getFollowList(
    userId: string,
    type: FollowListType,
    { limit, offset }: { limit: number, offset: number },
    signal?: AbortSignal
) : Promise<UserListResponse> {
    const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset)
    })

    const res = await fetch(`/api/users/${encodeURIComponent(userId)}/${type}?${params.toString()}`, {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    return await res.json()
}

export type UserSortField = "created_at" | "username"

export type SearchUsersParams = {
    limit: number
    offset: number
    q?: string
    createdFrom?: string
    createdTo?: string
    orderBy?: UserSortField
    order?: SortOrder
}

export type SearchUsersResponse = {
    data: UserProfile[]
    pagination: {
        total: number
    }
}

export async function searchUsers(
    { limit, offset, q, createdFrom, createdTo, orderBy, order }: SearchUsersParams,
    signal?: AbortSignal
) : Promise<SearchUsersResponse> {
    const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset)
    })

    if (q) params.set("q", q)
    if (createdFrom) params.set("createdFrom", createdFrom)
    if (createdTo) params.set("createdTo", createdTo)
    if (orderBy) params.set("order_by", orderBy)
    if (order) params.set("order", order)

    const res = await fetch(`/api/users?${params.toString()}`, {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    return res.json()
}