import { useSearchParams } from "react-router"
import type { SortOrder } from "../services/posts"
import type { UserSortField } from "../services/users"
import { isCalendarDate } from "../utils/dateRange"
import { useCallback, useMemo } from "react"
import { usernameField } from "@transcendence/shared/schemas/user"

export const SEARCH_PAGE_SIZE = 20
const MAX_OFFSET = 2147483647
const MAX_QUERY_LENGTH = 100

export type SearchTab = "users" | "posts"

export type SearchCriteria = {
    tab: SearchTab
    q: string
    from: string
    to: string
    order: SortOrder
    sort: UserSortField
    author: string
    page: number
}

export type EditableCriteria = Omit<SearchCriteria, "tab" | "page">

const DEFAULTS: Partial<Record<keyof EditableCriteria, string>> = {
    order: "desc",
    sort: "created_at"
}

function readDate(value: string | null): string {
    return value && isCalendarDate(value) ? value : ""
}

function readPage(value: string | null): number {
    const requested = Number(value ?? "1")
    const isValid = Number.isSafeInteger(requested)
        && requested > 0
        && (requested - 1) * SEARCH_PAGE_SIZE <= MAX_OFFSET
    return isValid ? requested - 1 : 0
}

export function useSearchCriteria() {
    const [searchParams, setSearchParams] = useSearchParams()

    const criteria = useMemo<SearchCriteria>(() => ({
        tab: searchParams.get("tab") === "posts" ? "posts" : "users",
        q: (searchParams.get("q") ?? "").slice(0, MAX_QUERY_LENGTH),
        from: readDate(searchParams.get("from")),
        to: readDate(searchParams.get("to")),
        order: searchParams.get("order") === "asc" ? "asc" : "desc",
        sort: searchParams.get("sort") === "username" ? "username" : "created_at",
        author: searchParams.get("author") ?? "",
        page: readPage(searchParams.get("page"))
    }), [searchParams])

    const updateCriteria = useCallback((changes: Partial<EditableCriteria>, replace = false) => {
        setSearchParams(prev => {
            const params = new URLSearchParams(prev)

            for (const [key, value] of Object.entries(changes)) {
                if (value === undefined) continue
                if (value === "" || value === DEFAULTS[key as keyof EditableCriteria])
                    params.delete(key)
                else
                    params.set(key, value)
            }

            params.delete("page")
            return params
        }, { replace })
    }, [setSearchParams])

    const changeTab = useCallback((tab: SearchTab) => {
        setSearchParams(prev => {
            const params = new URLSearchParams()
            const q = prev.get("q")

            if (q) params.set("q", q)
            if (tab === "posts") params.set("tab", "posts")
            
            return params
        })
    }, [setSearchParams])

    const changePage = useCallback((page: number, replace = false) => {
        setSearchParams(prev => {
            const params = new URLSearchParams(prev)

            if (page > 0) params.set("page", String(page + 1))
            else params.delete("page")

            return params
        }, { replace })
    }, [setSearchParams])

    const isDateRangeValid = !criteria.from || !criteria.to || criteria.from <= criteria.to
    const isAuthorValid = !criteria.author || usernameField.safeParse(criteria.author).success

    return { criteria, isDateRangeValid, isAuthorValid, updateCriteria, changeTab, changePage }
}