import { useEffect, useRef, useState } from "react"
import { getComments, type Comment } from "../services/comments"

export const COMMENTS_PAGE_SIZE = 20

type CommentsResult =
    | { status: "loading" }
    | { status: "ready", comments: Comment[], total: number, page: number }
    | { status: "error", page: number }

export function useComments(postId: string, onTotalChange: (total: number) => void) {

    const [result, setResult] = useState<CommentsResult>({ status: "loading" })
    const [page, setPage] = useState(0)
    const [reloadCount, setReloadCount] = useState(0)
    const goLastRef = useRef(false)

    useEffect(() => {
        const controller = new AbortController()

        async function loadComments() {
            try {
                const response = await getComments(postId, COMMENTS_PAGE_SIZE,
                                                    page * COMMENTS_PAGE_SIZE, controller.signal)
                if (controller.signal.aborted)
                    return

                onTotalChange(response.total)

                const lastValidPage = Math.max(0, Math.ceil(response.total / COMMENTS_PAGE_SIZE) - 1)
                const mustMove = page > lastValidPage
                    || (goLastRef.current && page !== lastValidPage)

                if (mustMove) {
                    setPage(lastValidPage)
                    return
                }
                goLastRef.current = false

                setResult({ status: "ready", comments: response.comments,
                    total: response.total, page })
            } catch {
                if (controller.signal.aborted)
                    return
                setResult({ status: "error", page })
            }
        }

        void loadComments()

        return () => controller.abort()
    }, [postId, page, reloadCount, onTotalChange])

    function goToPage(newPage: number) {
        goLastRef.current = false
        setResult({ status: "loading" })
        setPage(newPage)
    }

    function retry() {
        setResult({ status: "loading" })
        setReloadCount(count => count + 1)
    }

    function reload() {
        setReloadCount(count => count + 1)
    }

    function reloadLast() {
        goLastRef.current = true
        setReloadCount(count => count + 1)
    }

    const isLoading = result.status === "loading" || result.page !== page

    const totalPages = result.status === "ready"
        ? Math.ceil(result.total / COMMENTS_PAGE_SIZE)
        : 0

    return { result, page, totalPages, isLoading, goToPage, retry, reload, reloadLast }
}