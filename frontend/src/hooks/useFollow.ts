import { useEffect, useState } from "react"
import { getFollowInfo, type FollowInfo } from "../services/users"

export type FollowState =
    | { status: "loading" }
    | { status: "ready", info: FollowInfo }
    | { status: "error" }

type FollowResult = {
    userId: string
    viewerUsername: string | null
    state: FollowState
}

export function useFollow(
    userId: string | null,
    viewerUsername: string | null
) {
    const [result, setResult] = useState<FollowResult | null>(null)

    useEffect(() => {
        if (!userId) return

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

                setResult({
                    userId: targetId,
                    viewerUsername,
                    state: { status: "error" }
                })
            }
        }

        void loadFollowInfo(userId)

        return () => {
            controller.abort()
        }

    }, [userId, viewerUsername])

    const state: FollowState =
        result &&
        result.userId === userId &&
        result.viewerUsername === viewerUsername
            ? result.state
            : { status: "loading" }

    return state
}
