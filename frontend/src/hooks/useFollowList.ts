import { useEffect, useState } from "react"
import type { UserProfile } from "../services/auth"
import { useSearchParams } from "react-router"
import { getFollowList, type FollowListType } from "../services/users"

const MAX_OFFSET = 2147483647

type FollowListOptions = {
    userId: string
    type: FollowListType
    pageSize: number
}

type FollowListResult =
    | { status: "loading" }
    | { status: "ready", users: UserProfile[], total: number, page:number }
    | { status: "error", page: number }

export function useFollowList({ userId, type, pageSize} : FollowListOptions) {

    const [result, setResult] = useState<FollowListResult>({ status: "loading" })
    const [searchParams, setSearchParams] = useSearchParams()
    const [retryCount, setRetryCount] = useState(0)

    const requestedPage = Number(searchParams.get("page") ?? "1")

    const maxPage = Math.floor(MAX_OFFSET / pageSize) + 1

    const page = Number.isSafeInteger(requestedPage)
        && requestedPage > 0
        && requestedPage <= maxPage
        ? requestedPage - 1
        : 0

    useEffect(() => {
        const controller = new AbortController()

        async function loadUsers() {
            try {
                const response = await getFollowList(userId, type, {
                    limit: pageSize,
                    offset: page * pageSize
                }, controller.signal)

                if (controller.signal.aborted)
                    return

                const totalPages = Math.ceil(response.pagination.total / pageSize)
                const lastValidPage = Math.max(0, totalPages - 1)

                if (page > lastValidPage) {
                    setResult({ status: "loading" })
                    setSearchParams(prev => {
                        const params = new URLSearchParams(prev)
                        params.set("page", String(lastValidPage + 1))
                        return params
                    }, { replace: true })
                    return
                }

                setResult({
                    status: "ready",
                    users: response.data,
                    total: response.pagination.total,
                    page
                })
            } catch {
                if (controller.signal.aborted)
                    return
                setResult({ status: "error", page })
            }
        }

        void loadUsers()

        return () => controller.abort()
    }, [userId, type, page, pageSize, retryCount, setSearchParams])

    function handleRetry() {
        setResult({ status: "loading" })
        setRetryCount(count => count + 1)
    }

    function handlePageChange(newPage: number) {
        setResult({ status: "loading" })
        setSearchParams(prev => {
            const params = new URLSearchParams(prev)
            params.set("page", String(newPage + 1))
            return params
        })
    }

    const isLoading = result.status === "loading" || result.page !== page

    const totalPages = result.status === "ready"
        ? Math.ceil(result.total / pageSize)
        : 0

    return { result, page, totalPages, isLoading, handleRetry, handlePageChange}

}