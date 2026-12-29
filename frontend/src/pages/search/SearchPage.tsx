import { useCallback, useId } from "react";
import { useTranslation } from "react-i18next";
import { useSearchCriteria } from "../../hooks/useSearchCriteria";
import { useSearchResults } from "../../hooks/useSearchResults";
import UserListItem from "../../components/users/UserListItem";
import PostCard from "../../components/posts/PostCard";
import SearchBox from "../../components/search/SearchBox";
import SearchTabs from "../../components/search/SearchTabs";
import SearchFilters from "../../components/search/SearchFilters";
import PostsPagination from "../../components/posts/PostsPagination";

export default function SearchPage() {
    const { t } = useTranslation()

    const baseId = useId()
    const headingId = `${baseId}-heading`
    const panelId = `${baseId}-panel`
    const tabIds = { users: `${baseId}-tab-users`, posts: `${baseId}-tab-posts` }

    const { criteria, isDateRangeValid, isAuthorValid, updateCriteria, changeTab, changePage } = useSearchCriteria()

    const canSearch = isDateRangeValid && isAuthorValid

    const handleQueryCommit = useCallback((q: string) => {
        updateCriteria({ q }, true)
    }, [updateCriteria])

    const handlePageOutOfRange = useCallback((lastValidPage: number) => {
        changePage(lastValidPage, true)
    }, [changePage])

    const { result, isLoading, totalPages, retry } = useSearchResults(criteria, canSearch, handlePageOutOfRange)

    const filtersKey = [criteria.tab, criteria.from, criteria.to, criteria.author, criteria.sort, criteria.order].join("|")

    const readyResult = canSearch && !isLoading
                        && (result.status === "users" || result.status === "posts")
                        ? result
                        : null

    function renderResults() {
        if (!isDateRangeValid)
            return (
                <p role="alert" className="py-10 text-center text-sm text-danger">
                    { t("search.invalidRange") }
                </p>
            )
        if (!isAuthorValid)
            return (
                <p role="alert" className="py-10 text-center text-sm text-danger">
                    { t("search.invalidAuthor") }
                </p>
            )

        if (isLoading)
            return (
                <div role="status">
                    <span className="sr-only">{ t("search.loading") }</span>
                    { criteria.tab === "users" ? (
                        <ul aria-hidden className="flex flex-col animate-pulse">
                            { Array.from({ length: 5 }, (_, index) => (
                                <li key={index} className="flex items-center gap-3 py-3">
                                    <div className="size-12 rounded-full bg-soft-text/20" />
                                    <div className="h-4 w-32 rounded bg-soft-text/20" />
                                </li>
                            ))}    
                        </ul>
                    ) : (
                        <div aria-hidden className="grid grid-cols-2 gap-2 animate-pulse sm:grid-cols-3">
                            { Array.from({ length: 6 }, (_, index) => (
                                <div key={index} className="aspect-square rounded-lg bg-soft-text/20" />
                            ))}
                        </div>
                    )}
                </div>        
            )
        
        if (result.status === "error")
            return (
                <div className="flex flex-col items-center gap-4 py-10">
                    <p className="text-sm text-danger">
                        { t("search.loadError") }
                    </p>
                    <button type="button" onClick={retry} 
                            className="cursor-pointer rounded-md bg-soft-text/20 px-4 py-2
                                        text-sm font-medium transition-colors hover:bg-soft-text/30">
                        { t("retry") }
                    </button>
                </div>
            )

        if (result.status === "authorNotFound")
            return (
                <p className="py-10 text-center text-soft-text">
                    { t("search.authorNotFound", { username: criteria.author }) }
                </p>
            )

        if (!readyResult)
            return null

        if (readyResult.total === 0)
            return (
                <p className="py-10 text-center text-soft-text">
                    { t("search.empty") }
                </p>
            )

        if (readyResult.status === "users")
            return (
                <ul className="flex flex-col divide-y divide-soft-text/20">
                    { readyResult.users.map((user) => (
                        <UserListItem key={user.id} user={user} />
                    ))}
                </ul>
            )

        return (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                { readyResult.posts.map((post) => (
                    <div key={post.id} className="flex min-w-0 flex-col gap-1">
                        <PostCard post={post} variant="profile" />
                        { post.caption && (
                            <p className="line-clamp-2 break-words text-sm text-soft-text">
                                { post.caption }
                            </p>
                        )}
                    </div>
                ))}
            </div>
        )
    }

    return (
        <section aria-labelledby={headingId} className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            <h2 id={headingId} className="text-2xl font-semibold">
                { t("search.title") }
            </h2>

            <SearchBox value={criteria.q} onCommit={handleQueryCommit} />

            <SearchTabs tab={criteria.tab} tabIds={tabIds} panelId={panelId} onChange={changeTab} />

            <div role="tabpanel" id={panelId} aria-labelledby={tabIds[criteria.tab]}
                    className="flex flex-col gap-4">
                <SearchFilters key={filtersKey} criteria={criteria} onApply={updateCriteria} />

                { readyResult && (
                    <p role="status" className="text-sm text-soft-text">
                        { t("search.resultCount", { count: readyResult.total }) }
                    </p>
                )}

                { renderResults() }

                { readyResult && (
                    <PostsPagination page={criteria.page} totalPages={totalPages}
                                        onPageChange={changePage} />
                )}
            </div>
        </section>
    )
}