import { useEffect, useState } from "react";
import type { UserProfile } from "../services/auth";
import { getPosts, type Post } from "../services/posts";
import { SEARCH_PAGE_SIZE, type SearchCriteria } from "./useSearchCriteria";
import { startOfDayIso, startOfNextDayIso } from "../utils/dateRange";
import { getUserByUsername, searchUsers } from "../services/users";
import { ApiError } from "../services/api";
import { usePostCommentCounts } from "./usePostCommentCounts";

type SearchResult = 
    | { status: "loading" }
    | { status: "users", key: string, users: UserProfile[], total: number }
    | { status: "posts", key: string, posts: Post[], total: number }
    | { status: "authorNotFound", key: string }
    | { status: "error", key: string }

export function useSearchResults(
    criteria: SearchCriteria,
    enabled: boolean,
    onPageOutOfRange: (lastValidPage: number) => void
) {
    const [result, setResult] = useState<SearchResult>({ status: "loading" })
    const [reloadCount, setReloadCount] = useState(0)
    const {
        subscribe: subscribeCommentCounts,
        getVersion: getCommentCountVersion,
        withLatestCommentCount
    } = usePostCommentCounts()

    const key = JSON.stringify(criteria)
    
    useEffect(() => subscribeCommentCounts(event => {
        setResult(prev => {
            if (prev.status !== "posts") return prev

            const target = prev.posts.find(post => post.id === event.postId)
            if (!target || target.commentCount === event.commentCount) return prev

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
        if (!enabled) return

        const controller = new AbortController()
        const { signal } = controller

        async function search() {
            const createdFrom = criteria.from ? startOfDayIso(criteria.from) : undefined
            const createdTo = criteria.to ? startOfNextDayIso(criteria.to) : undefined 
            const offset = criteria.page * SEARCH_PAGE_SIZE
            const commentSince = getCommentCountVersion()

            try {
                let next: SearchResult
                let total: number

                if (criteria.tab === "users") {
                    const response = await searchUsers({
                        limit: SEARCH_PAGE_SIZE, offset, q: criteria.q,
                        createdFrom, createdTo,
                        orderBy: criteria.sort, order: criteria.order
                    }, signal)

                    total = response.pagination.total
                    next = { status: "users", key, users: response.data, total }
                } else {
                    let userId: string | undefined

                    if (criteria.author) {
                        try {
                            userId = (await getUserByUsername(criteria.author, signal)).id
                        } catch (err) {
                            if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
                                if (!signal.aborted)
                                    setResult({ status: "authorNotFound", key })
                                return
                            }
                            throw err
                        }
                    }

                const response = await getPosts({
                    limit: SEARCH_PAGE_SIZE, offset, userId, q: criteria.q,
                    createdFrom, createdTo, order: criteria.order
                }, signal)

                total = response.pagination.total
                next = {
                    status: "posts",
                    key,
                    posts: response.data.map(post => withLatestCommentCount(post, commentSince)),
                    total
                }
                }

                if (signal.aborted) return

                const lastValidPage = Math.max(0, Math.ceil(total / SEARCH_PAGE_SIZE) - 1)
                if (criteria.page > lastValidPage) {
                    onPageOutOfRange(lastValidPage)
                    return
                }
                setResult(next)
            } catch {
                if (signal.aborted) return
                setResult({ status: "error", key })
            }
        }

        void search()

        return () => controller.abort()
    }, [criteria, key, enabled, reloadCount, onPageOutOfRange,
        getCommentCountVersion, withLatestCommentCount
    ])


    function retry() {
        setResult({ status: "loading" })
        setReloadCount(count => count + 1)
    }

    const isLoading = enabled && (result.status === "loading" || result.key !== key)

    const totalPages = result.status === "users" || result.status === "posts"
        ? Math.ceil(result.total / SEARCH_PAGE_SIZE)
        : 0

    return { result, isLoading, totalPages, retry }
}
