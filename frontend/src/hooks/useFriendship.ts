import { useEffect, useRef, useState } from "react"
import {
    getFriendInfo,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    removeFriend,
    type FriendInfo
} from "../services/friends"

export type FriendshipState =
    | { status: "loading" }
    | { status: "ready", info: FriendInfo }
    | { status: "error" }

type FriendshipResult = {
    userId: string
    viewerUsername: string
    state: FriendshipState
}

export function useFriendship(
    userId: string | null,
    viewerUsername: string | null
) {
    const [result, setResult] =
        useState<FriendshipResult | null>(null)

    const [retryCount, setRetryCount] = useState(0)

    const [pending, setPending] = useState(false)

    const mutationLock = useRef(false)

    useEffect(() => {
        if (!userId || !viewerUsername || pending)
            return

        const controller = new AbortController()

        async function loadFriendInfo(
            targetId: string,
            viewer: string
        ) {
            try {
                const info = await getFriendInfo(
                    targetId,
                    controller.signal
                )

                if (controller.signal.aborted)
                    return

                setResult({
                    userId: targetId,
                    viewerUsername: viewer,
                    state: { status: "ready", info }
                })

            } catch {
                if (controller.signal.aborted)
                    return

                setResult({
                    userId: targetId,
                    viewerUsername: viewer,
                    state: { status: "error" }
                })
            }
        }

        void loadFriendInfo(userId, viewerUsername)

        return () => {
            controller.abort()
        }

    }, [userId, viewerUsername, pending, retryCount])

    const state: FriendshipState =
        result &&
        result.userId === userId &&
        result.viewerUsername === viewerUsername
            ? result.state
            : { status: "loading" }

    function retry() {
        if (!userId || !viewerUsername || mutationLock.current)
            return

        setResult(null)
        setRetryCount(previous => previous + 1)
    }

    async function runMutation(
        action: (id: string) => Promise<void>,
        id: string
    ): Promise<void> {
        if (
            !userId ||
            !viewerUsername ||
            state.status !== "ready" ||
            mutationLock.current
        ) {
            return
        }

        mutationLock.current = true
        setPending(true)

        try {
            await action(id)

            setResult(null)

        } finally {
            mutationLock.current = false
            setPending(false)
        }
    }

    async function send(targetId: string): Promise<void> {
        if (
            state.status !== "ready" ||
            state.info.status !== "none" ||
            targetId !== userId
        ) {
            return
        }

        await runMutation(sendFriendRequest, targetId)
    }

    async function accept(friendshipId: string): Promise<void> {
        if (
            state.status !== "ready" ||
            state.info.status !== "pending_received" ||
            state.info.friendshipId !== friendshipId
        ) {
            return
        }

        await runMutation(acceptFriendRequest, friendshipId)
    }

    async function decline(friendshipId: string): Promise<void> {
        if (
            state.status !== "ready" ||
            state.info.status !== "pending_received" ||
            state.info.friendshipId !== friendshipId
        ) {
            return
        }

        await runMutation(declineFriendRequest, friendshipId)
    }

    async function remove(friendshipId: string): Promise<void> {
        if (
            state.status !== "ready" ||
            state.info.status !== "accepted" ||
            state.info.friendshipId !== friendshipId
        ) {
            return
        }

        await runMutation(removeFriend, friendshipId)
    }

    return {
        state,
        pending,
        retry,
        send,
        accept,
        decline,
        remove
    }
}
