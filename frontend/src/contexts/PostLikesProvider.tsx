import { useCallback, useRef, useState, type ReactNode } from "react";
import { ApiError } from "../services/api";
import { useNavigate } from "react-router";
import { type PostLikeListener, PostLikesContext, type PostLikeEvent } from "./PostLikesContext";
import { likePost, unlikePost } from "../services/posts";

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

    async function toggleLike(postId: string, likedByMe: boolean): Promise<string|null> {
        if (pendingRef.current.has(postId)) return null

        setPending(postId, true)
        try {
            const like = likedByMe ? await unlikePost(postId) : await likePost(postId)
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
            subscribe
        }}>
            { children }
        </PostLikesContext.Provider>
    )
}