import { throwApiError } from "./api"
import type { UserProfile } from "./auth"

export type Comment = {
    id: string
    postId: string
    content: string
    createdAt: string
    author: UserProfile
}

export type CommentList = {
    comments: Comment[]
    total: number
    limit: number
    offset: number
}

function commentsUrl(postId: string) {
    return `/api/posts/${encodeURIComponent(postId)}/comments`
}

export async function getComments(postId: string, limit: number, offset: number,
                                    signal?: AbortSignal): Promise<CommentList> {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })

    const res = await fetch(`${commentsUrl(postId)}?${params.toString()}`, {
        credentials: "include",
        signal
    })

    if (!res.ok) await throwApiError(res)

    return res.json()
}

export async function createComment(postId: string, content: string): Promise<Comment> {
    const res = await fetch(commentsUrl(postId), {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        credentials: "include",
        body: JSON.stringify({ content: content.trim() })
    })

    if (!res.ok) await throwApiError(res)

    const body = await res.json()
    return body.data
}

export async function deleteComment(postId: string, commentId: string): Promise<void> {
    const res = await fetch(`${commentsUrl(postId)}/${encodeURIComponent(commentId)}`, {
        method: "DELETE",
        credentials: "include"
    })

    if (!res.ok) await throwApiError(res)
}
