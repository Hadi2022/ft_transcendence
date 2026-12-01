import { useEffect, useRef, useState } from "react"
import { getFollowInfo, followUser, unfollowUser, type FollowInfo } from "../services/users"

export type FollowState =
    | { status: "loading" }
    | { status: "ready", info: FollowInfo }
    | { status: "error" }

type FollowResult = {
    userId: string
    viewerUsername: string | null
    state: FollowState
}

type FollowMutation = {
    userId: string
    viewerUsername: string
    pending: boolean
    error: boolean
}

export function useFollow(
    userId: string | null,
    viewerUsername: string | null
) {
    const [result, setResult] = useState<FollowResult | null>(null)

    const [retryCount, setRetryCount] = useState(0)

    const [syncing, setSyncing] = useState(false)

    const [mutation, setMutation] =
        useState<FollowMutation | null>(null)

    const mutationLock = useRef(false)

    const pending = mutation?.pending ?? false

    useEffect(() => {
        if (!userId || pending) return

        const controller = new AbortController()

        async function loadFollowInfo(targetId: string) {
            try {
                const info = await getFollowInfo(
                    targetId,
                    controller.signal
                )

                if (controller.signal.aborted)
                    return

                setResult({
                    userId: targetId,
                    viewerUsername,
                    state: { status: "ready", info }
                })

            } catch {
                if (controller.signal.aborted)
                    return

                setResult(previous => {
                    if (
                        previous &&
                        previous.userId === targetId &&
                        previous.viewerUsername === viewerUsername &&
                        previous.state.status === "ready"
                    ) {
                        return previous
                    }

                    return {
                        userId: targetId,
                        viewerUsername,
                        state: { status: "error" }
                    }
                })
            } finally {
                if (!controller.signal.aborted)
                    setSyncing(false)
            }
        }

        void loadFollowInfo(userId)

        return () => {
            controller.abort()
        }

    }, [userId, viewerUsername, pending, retryCount])

    const state: FollowState =
        result &&
        result.userId === userId &&
        result.viewerUsername === viewerUsername
            ? result.state
            : { status: "loading" }

    function retry() {
        if (!userId || mutationLock.current || syncing)
            return

        setResult(null)
        setRetryCount(previous => previous + 1)
    }

    async function toggleFollow() {
        if (
            !userId ||
            !viewerUsername ||
            state.status !== "ready" ||
            state.info.isFollowing === null ||
            mutationLock.current ||
            syncing
        ) {
            return
        }

        const targetId = userId
        const viewer = viewerUsername
        const wasFollowing = state.info.isFollowing

        mutationLock.current = true

        setMutation({
            userId: targetId,
            viewerUsername: viewer,
            pending: true,
            error: false
        })

        try {
            if (wasFollowing)
                await unfollowUser(targetId)
            else
                await followUser(targetId)

            setResult(previous => {
                if (
                    !previous ||
                    previous.userId !== targetId ||
                    previous.viewerUsername !== viewer ||
                    previous.state.status !== "ready"
                ) {
                    return previous
                }

                return {
                    ...previous,
                    state: {
                        status: "ready",
                        info: {
                            ...previous.state.info,
                            isFollowing: !wasFollowing,
                            followersCount:
                                previous.state.info.followersCount +
                                (wasFollowing ? -1 : 1)
                        }
                    }
                }
            })

            setSyncing(true)
            setMutation(null)

        } catch {
            setMutation({
                userId: targetId,
                viewerUsername: viewer,
                pending: false,
                error: true
            })

        } finally {
            mutationLock.current = false
        }
    }

    return {
        state,
        pending,
        syncing,
        mutationError:
            mutation?.error === true &&
            mutation.userId === userId &&
            mutation.viewerUsername === viewerUsername,
        toggleFollow,
        retry
    }
}
