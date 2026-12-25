import { useCallback, useEffect, useState } from "react";
import { getMyAnalytics, type AnalyticsPeriod, type UserAnalytics } from "../services/analytics";
import { ApiError } from "../services/api";

export type AnalyticsResult = 
    | { status: "ready", key: string, data: UserAnalytics }
    | { status: "unauthorized", key: string }
    | { status: "error", key: string }

export function useAnalytics(period: AnalyticsPeriod, userId: string | null) {

    const [result, setResult] = useState<AnalyticsResult|null>(null)
    const [attempt, setAttempt] = useState(0)

    const key = `${userId}|${period}|${attempt}`

    const [activeKey, setActiveKey] = useState(key)

    if (activeKey !== key) {
        setActiveKey(key)
        setResult(null)
    }

    useEffect(() => {
        const controller = new AbortController()

        getMyAnalytics(period, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted)
                    setResult({ status: "ready", key, data })
            })
            .catch((err: unknown) => {
                if (controller.signal.aborted) return
                setResult(err instanceof ApiError && err.status === 401
                    ? { status: "unauthorized", key }
                    : { status: "error", key }
                )
            })
            return () => controller.abort()
    }, [key, period])

    const currentResult = result?.key === key ? result : null

    const retry = useCallback(() => {
        setAttempt((n) => n + 1)
    }, [])

    return ( { result: currentResult, retry })
}