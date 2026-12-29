import { useCallback, useRef, useState, type ReactNode } from "react";
import { ApiError } from "../services/api";
import { useNavigate } from "react-router";
import { type PostLikeListener, PostLikesContext, type PostLikeEvent } from "./PostLikesContext";
import { likePost, unlikePost, type Post, type PostLikeState } from "../services/posts";

function getLikeErrorKey(err: unknown): string {
    if (err instanceof ApiError && err.status === 400)
        return "posts.like.genericError"
    return "posts.like.error"   
}

export default function PostLikesProvider({ children }: { children: ReactNode }) {
    const navigate = useNavigate()

    const pendingRef = useRef(new Set<string>())
    const [pendingsIds, setPendingsIds] = useState<ReadonlySet<string>>(new Set())
    const listeners = useRef(new Set<PostLikeListener>())
    const version = useRef(0)
    const latest = useRef(new Map<string, { like: PostLikeState, version: number }>())

    function setPending(postId: string, pending: boolean) {
        if (pending) pendingRef.current.add(postId)
        else pendingRef.current.delete(postId)
        setPendingsIds(new Set(pendingRef.current))
    }

    function emit(event: PostLikeEvent) {
        listeners.current.forEach(listener => listener(event))
    }

    const subscribe = useCallback((listener: PostLikeListener) => {
        listeners.current.add(listener)
        return () => { listeners.current.delete(listener)}
    }, [])

    const getVersion = useCallback(() => version.current, [])
    const withLatestLike = useCallback((post: Post, since: number): Post => {
        const entry = latest.current.get(post.id)
        return entry && entry.version > since ? { ...post, ...entry.like } : post
    }, [])

    async function toggleLike(postId: string, likedByMe: boolean): Promise<string|null> {
        if (pendingRef.current.has(postId)) return null

        setPending(postId, true)
        try {
            const like = likedByMe ? await unlikePost(postId) : await likePost(postId)
            version.current += 1
            latest.current.set(postId, { like, version: version.current })
            emit({ type: "updated", postId, like})
            return null
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                navigate("/login", { replace: true })
                return null
            }
            if (err instanceof ApiError && err.status === 404) {
                emit({ type: "removed", postId })
                return null
            }
            return getLikeErrorKey(err)
        } finally {
            setPending(postId, false)
        }
    }

    return (
        <PostLikesContext.Provider value={{
            isPending: (postId) => pendingsIds.has(postId),
            toggleLike,
            subscribe,
            getVersion,
            withLatestLike
        }}>
            { children }
        </PostLikesContext.Provider>
    )
}