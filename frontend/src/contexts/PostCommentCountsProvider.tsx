import { useCallback, useMemo, useRef, type ReactNode } from "react";
import type { Post } from "../services/posts";
import { getComments } from "../services/comments";
import { PostCommentCountsContext, type CommentCountEvent, type CommentCountListener } from "./PostCommentCountsContext";

export default function PostCommentCountsProvider({ children }: { children: ReactNode }) {
    const listeners = useRef(new Set<CommentCountListener>())
    const version = useRef(0)
    const latest = useRef(new Map<string, { commentCount: number, version: number }>())
    const lastRequest = useRef(new Map<string, number>())

    const subscribe = useCallback((listener: CommentCountListener) => {
        listeners.current.add(listener)
        return () => { listeners.current.delete(listener) }
    }, [])

    const getVersion = useCallback(() => version.current, [])

    const withLatestCommentCount = useCallback((post: Post, since: number): Post => {
        const entry = latest.current.get(post.id)
        return entry && entry.version > since
            ? { ...post, commentCount: entry.commentCount }
            : post
    }, [])

    const refreshCommentCount = useCallback(async (postId: string) => {
        const requestId = (lastRequest.current.get(postId) ?? 0) + 1
        lastRequest.current.set(postId, requestId)

        try {
            const { total } = await getComments(postId, 1, 0)
            if (lastRequest.current.get(postId) !== requestId) return

            version.current += 1
            latest.current.set(postId, { commentCount: total, version: version.current })

            const event: CommentCountEvent = { postId, commentCount: total }
            listeners.current.forEach(listener => listener(event))
        } catch {
            // Without internet or deleted post: every view will be fixed in the next reload
        }
    }, [])

    const value = useMemo(
        () => ({ refreshCommentCount, subscribe, getVersion, withLatestCommentCount }),
        [refreshCommentCount, subscribe, getVersion, withLatestCommentCount]
    )

    return (
        <PostCommentCountsContext.Provider value={value}>
            { children }
        </PostCommentCountsContext.Provider>
    )
}