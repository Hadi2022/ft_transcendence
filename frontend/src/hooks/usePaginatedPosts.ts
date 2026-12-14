import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"
import { getPosts, type Post } from "../services/posts"
import { usePostCommentCounts } from "./usePostCommentCounts"
import { usePostLikes } from "./usePostLikes"

type PaginatedPostsOptions = {
    pageSize: number //Profile & Global Feed
    userId?: string //Only Profile
}

type PostsResult =
    | { status: "loading" }
    | { status: "ready", posts: Post[], total: number, page: number, postRemoved?: boolean }
    | { status: "error", page: number }

export function usePaginatedPosts({
    pageSize,
    userId
}: PaginatedPostsOptions) {

    const [result, setResult] = useState<PostsResult>({
        status: "loading"
    })

    const [searchParams, setSearchParams] = useSearchParams()

    const requestedPage = Number(searchParams.get("page") ?? "1")

    const page = Number.isSafeInteger(requestedPage)
        && requestedPage > 0
        && requestedPage <= Math.floor(Number.MAX_SAFE_INTEGER / pageSize)
        ? requestedPage - 1
        : 0

    const [retryCount, setRetryCount] = useState(0)
    
    const { subscribe, getVersion, withLatestLike } = usePostLikes()

    useEffect(() => subscribe(event => {
        setResult(prev => {
            if (prev.status !== "ready") return prev
            if (!prev.posts.some(post => post.id === event.postId)) return prev

            if (event.type === "updated")
                return { ...prev, posts: prev.posts.map(post => 
                    post.id === event.postId ? { ...post, ...event.like } : post
                )}
            return { ...prev,
                    posts: prev.posts.filter(post => post.id !== event.postId),
                    total: Math.max(0, prev.total - 1),
                    postRemoved: true
            }
        })
    }), [subscribe])

    const {
        subscribe: subscribeCommentCounts,
        getVersion: getCommentCountVersion,
        withLatestCommentCount
    } = usePostCommentCounts()

    useEffect(() => subscribeCommentCounts(event => {
        setResult(prev => {
            if (prev.status !== "ready") return prev
            if (!prev.posts.some(post => post.id === event.postId)) return prev

            return {
                ...prev,
                posts: prev.posts.map(post => 
                    post.id === event.postId
                        ? { ...post, commentCount: event.commentCount }
                        : post
                )
            }
        })
    }), [subscribeCommentCounts])

    useEffect(() => {

        const controller = new AbortController()

        async function loadPosts() {
            try {
                const since = getVersion()
                const commentSince = getCommentCountVersion()
                const response = await getPosts({
                    userId,
                    limit: pageSize,
                    offset: page * pageSize
                }, controller.signal)

                if (controller.signal.aborted)
                    return

                const totalPages = Math.ceil(
                    response.pagination.total / pageSize
                )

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
                    posts: response.data.map(post =>
                        withLatestCommentCount(withLatestLike(post, since), commentSince)
                    ),
                    total: response.pagination.total,
                    page: page
                })

            } catch {
                if (controller.signal.aborted)
                    return

                setResult({ status: "error", page: page })
            }
        }

        void loadPosts()

        return () => {
            controller.abort()
        }

    }, [userId, page, pageSize, retryCount, setSearchParams, getVersion, withLatestLike,
        getCommentCountVersion, withLatestCommentCount])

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

    function updatePost(updated: Post) {
        setResult(prev => prev.status !== "ready" ? prev : {
            ...prev,
            posts: prev.posts.map(post => 
                post.id === updated.id
                    ? { ...post, caption: updated.caption, updatedAt: updated.updatedAt }
                    : post
            )
        })
    }

    const isLoading = result.status === "loading"
        || result.page !== page

    const totalPages = result.status === "ready"
        ? Math.ceil(result.total / pageSize)
        : 0

    return {
        result,
        page,
        totalPages,
        isLoading,
        handleRetry,
        handlePageChange,
        updatePost,
        postRemoved: result.status === "ready" && result.postRemoved === true
    }
}