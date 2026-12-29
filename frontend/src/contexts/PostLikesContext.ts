import { createContext } from "react";
import type { Post, PostLikeState } from "../services/posts";

export type PostLikeEvent = 
    | { type: "updated", postId: string, like: PostLikeState }
    | { type: "removed", postId: string }

export type PostLikeListener = (event: PostLikeEvent) => void

export interface PostLikesContextValue {
    isPending: (postId: string) => boolean
    toggleLike: (postId: string, likedByMe: boolean) => Promise<string|null>
    subscribe: (listener: PostLikeListener) => () => void
    getVersion: () => number
    withLatestLike: (post: Post, since: number) => Post
}

export const PostLikesContext =
    createContext<PostLikesContextValue|null>(null)
