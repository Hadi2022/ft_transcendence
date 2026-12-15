import { useCallback, useMemo, useRef, type ReactNode } from "react";
import type { Post } from "../services/posts";
import { getComments } from "../services/comments";
import { PostCommentCountsContext, type CommentCountEvent, type CommentCountListener } from "./PostCommentCountsContext";

const MAX_REFRESH_ATTEMPTS = 3

export default function PostCommentCountsProvider({ children }: { children: ReactNode }) {
    const listeners = useRef(new Set<CommentCountListener>())
    const version = useRef(0)
    const latest = useRef(new Map<string, { commentCount: number, version: number }>())

    const clock = useRef(0)
    const acceptedAt = useRef(new Map<string, number>())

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

    const beginRead = useCallback(() => ++clock.current, [])

    const commitTotal = useCallback((postId: string, startedAt: number, total: number): boolean => {
        const lastAccepted = acceptedAt.current.get(postId) ?? 0

        if (startedAt < lastAccepted)
            return false

        acceptedAt.current.set(postId, ++clock.current)
        version.current += 1
        latest.current.set(postId, { commentCount: total, version: version.current})

        const event: CommentCountEvent = { postId, commentCount: total }
        listeners.current.forEach(listener => listener(event))
        return true
    }, [])

    const refreshCommentCount = useCallback(async (postId: string) => {
        for (let attempt = 0; attempt < MAX_REFRESH_ATTEMPTS; attempt++) {
            const startedAt = beginRead()
            try {
                const { total } = await getComments(postId, 1, 0)
                if (commitTotal(postId, startedAt, total))
                    return
            } catch {
                // Without internet or deleted post: every view will be fixed in the next reload
                return
            }
        }
    }, [beginRead, commitTotal])

    const value = useMemo(
        () => ({ refreshCommentCount, subscribe, getVersion, withLatestCommentCount, beginRead, commitTotal}),
        [refreshCommentCount, subscribe, getVersion, withLatestCommentCount, beginRead, commitTotal]
    )

    return (
        <PostCommentCountsContext.Provider value={value}>
            { children }
        </PostCommentCountsContext.Provider>
    )

}