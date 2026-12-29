import { throwApiError } from "./api"
import type { UserProfile } from "./auth"
import { getResponseData, uploadWithProgress, type UploadProgress } from "./upload"

export type MediaType = "IMAGE" | "TEXT"

export type Post = {
    id: string
    userId: string
    multimediaUrl: string
    thumbnailUrl: string | null
    mediaType: MediaType
    originalFileName: string | null
    caption: string | null
    createdAt: string
    updatedAt: string
    user: UserProfile
    likeCount: number
    likedByMe: boolean | null
    commentCount: number
}

export type PostLikeState = {
    likeCount: number
    likedByMe: boolean
}

export type ListPostsResponse = {
    data: Post[]
    pagination: {
        total: number
    }
}

export type SortOrder = "asc" | "desc"

export type ListPostsParams = {
    limit: number
    offset: number
    userId?: string
    q?: string
    createdFrom?: string
    createdTo?: string
    order?: SortOrder
}

function parseCreatedPost(body: unknown): Post | null {
    const data = getResponseData(body)
    if (!data || typeof data.id !== "string")
        return null
    return data as Post
}

export async function createPost(
    file: File,
    caption: string,
    signal?: AbortSignal,
    onProgress?: (progress: UploadProgress) => void
): Promise<Post> {
    const formData = new FormData()
    formData.append("image", file)

    const trimmedCaption = caption.trim()
    if (trimmedCaption)
        formData.append("caption", trimmedCaption)

    return uploadWithProgress({
        method: "POST",
        url: "/api/posts",
        body: formData,
        signal,
        onProgress,
        parseResponse: parseCreatedPost
    })
}

export async function getPostById(id: string): Promise<Post> {
    const res = await fetch(`/api/posts/${encodeURIComponent(id)}`, {
        credentials: "include"
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    return (body.data)
}

export async function getPosts(
    { limit, offset, userId, q, createdFrom, createdTo, order }: ListPostsParams,
	signal?: AbortSignal
): Promise<ListPostsResponse> {

    const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset)
    })

	/*  If a user identifier is provided, we add it to the query.
		Otherwise, we retrieve posts from all authors. */
    if (userId !== undefined) params.set("userId", userId)
    
    if (q) params.set("q", q)
    if (createdFrom) params.set("createdFrom", createdFrom)
    if (createdTo) params.set("createdTo", createdTo)
    if (order) params.set("order", order)

    const res = await fetch(`/api/posts?${params.toString()}`, {
        credentials: "include",
		signal
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    return body
}

export async function likePost(id: string): Promise<PostLikeState> {
    const res = await fetch(`/api/posts/${encodeURIComponent(id)}/likes`, {
        method: "POST",
        credentials: "include"
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()
    return body.data
}

export async function unlikePost(id: string): Promise<PostLikeState> {
    const res = await fetch(`/api/posts/${encodeURIComponent(id)}/likes`, {
        method: "DELETE",
        credentials: "include"
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()
    return body.data
}

export async function updatePostCaption(id:  string, caption: string | null): Promise<Post> {
    const res = await fetch(`/api/posts/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ caption })
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()

    return (body.data)
}

export async function deletePost(id: string, signal?: AbortSignal): Promise<void> {
    const res = await fetch(`/api/posts/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)
}
