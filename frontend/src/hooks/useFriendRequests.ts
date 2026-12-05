import { useEffect, useState } from "react";
import { getFriendRequests, type FriendRequest } from "../services/friends";

type FriendRequestsResult =
    | { status: "loading" }
    | { status: "ready", requests: FriendRequest[]}
    | { status: "error" }

export function useFriendRequests() {
    const [result, setResult] = useState<FriendRequestsResult>({ status: "loading"})
    const [retryCount, setRetryCount] = useState(0)

    useEffect(() => {
        const controller = new AbortController()

        async function loadRequests() {
            try {
                const requests = await getFriendRequests(controller.signal)
                if (controller.signal.aborted) return
                setResult({ status: "ready", requests })
            } catch {
                if (controller.signal.aborted) return
                setResult({ status: "error" })
            }
        }

        void loadRequests()

        return () => controller.abort()
    }, [retryCount])

    function retry() {
        setResult({ status: "loading" })
        setRetryCount(count => count + 1)
    }

    function  removeRequest(requestId: string) {
        setResult(prev => 
            prev.status === "ready"
            ? { status: "ready", requests: prev.requests.filter(r => r.id !== requestId) }
            : prev
        )
    }

    return { result, retry, removeRequest }
}