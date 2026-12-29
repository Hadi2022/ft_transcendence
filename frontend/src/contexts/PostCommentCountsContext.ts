import { createContext } from "react"
import type { Post } from "../services/posts"

export type CommentCountEvent = { postId: string, commentCount: number }

export type CommentCountListener = (event: CommentCountEvent) => void

export interface PostCommentCountsContextValue {
    refreshCommentCount: (postId: string) => Promise<void>
    subscribe: (listener: CommentCountListener) => () => void
    getVersion: () => number
    withLatestCommentCount: (post: Post, since: number) => Post
    beginRead: () => number
    commitTotal: (postId: string, startedAt: number, total: number) => boolean
}

export const PostCommentCountsContext =
    createContext<PostCommentCountsContextValue|null>(null)