import { useTranslation } from "react-i18next"
import type { EditableCriteria, SearchCriteria } from "../../hooks/useSearchCriteria"
import { useId, useState, type SubmitEvent } from "react"
import type { UserSortField } from "../../services/users"
import type { SortOrder } from "../../services/posts"
import { usernameField } from "@transcendence/shared/schemas/user"

type SearchFiltersProps = {
    criteria: SearchCriteria
    onApply: (changes: Partial<EditableCriteria>) => void
}

const fieldClass = `rounded-md bg-white px-3 py-2 text-zinc-800
                    focus-visible:outline-2 focus-visible:outline-offset-2
                    focus-visible:outline-blue-400`

export default function SearchFilters({ criteria, onApply }: SearchFiltersProps) {
    const { t } = useTranslation()
    const id = useId()
    const errorId = `${id}-error`

    const [from, setFrom] = useState(criteria.from)
    const [to, setTo] = useState(criteria.to)
    const [author, setAuthor] = useState(criteria.author)
    const [sort, setSort] = useState<UserSortField>(criteria.sort)
    const [order, setOrder] = useState<SortOrder>(criteria.order)

    const isPosts = criteria.tab === "posts"
    const isRangeValid = !from || !to || from <= to
    const trimmedAuthor = author.trim()
    const authorIssue = isPosts && trimmedAuthor
                        ? usernameField.safeParse(trimmedAuthor).error?.issues[0]
                        : undefined
    const authorError = authorIssue
                        ? t(`auth.fieldErrors.${authorIssue.message}`, {
                            defaultValue: t("auth.fieldErrors.INVALID_VALUE")
                        })
                        : null
    const authorErrorId = `${id}-author-error`
    const canApply = isRangeValid && !authorError

    const orderLabels = !isPosts && sort === "username"
        ? { asc: t("search.orderAz"), desc: t("search.orderZa") }
        : { asc: t("search.orderOldest"), desc: t("search.orderNewest") }

    function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!canApply) return

        onApply(isPosts
            ? { from, to, order, author: trimmedAuthor }
            : { from, to, order, sort })
    }

    function handleClear() {
        setFrom("")
        setTo("")
        setAuthor("")
        setSort("created_at")
        setOrder("desc")
        onApply({ from: "", to: "", author: "", sort: "created_at", order: "desc" })
    }

    return (
        <form onSubmit={handleSubmit}
                className="flex flex-wrap items-end gap-3 rounded-xl bg-surface p-4">
            <div className="flex flex-col gap-1">
                <label htmlFor={`${id}-from`} className="text-sm text-soft-text">
                    { t(isPosts ? "search.publishedFrom" : "search.registeredFrom") }
                </label>
                <input id={`${id}-from`} type="date" value={from}
                        max={to || undefined}
                        onChange={(e) => setFrom(e.target.value)}
                        aria-invalid={!isRangeValid}
                        aria-describedby={isRangeValid ? undefined : errorId}
                        className={fieldClass} />
            </div>

            <div className="flex flex-col gap-1">
                <label htmlFor={`${id}-to`} className="text-sm text-soft-text">
                    { t(isPosts ? "search.publishedTo" : "search.registeredTo") }
                </label>
                <input id={`${id}-to`} type="date" value={to}
                        min={from || undefined}
                        onChange={(e) => setTo(e.target.value)}
                        aria-invalid={!isRangeValid}
                        aria-describedby={isRangeValid ? undefined : errorId}
                        className={fieldClass} />
            </div>

            { isPosts ? (
                <div className="flex flex-col gap-1">
                    <label htmlFor={`${id}-author`} className="text-sm text-soft-text">
                        { t("search.author") }
                    </label>
                    <input id={`${id}-author`} type="text" value={author}
                            onChange={(e) => setAuthor(e.target.value)}
                            placeholder={ t("search.authorPlaceholder") }
                            autoComplete="off"
                            aria-invalid={Boolean(authorError)}
                            aria-describedby={authorError ? authorErrorId : undefined}
                            className={fieldClass} />
                    {
                        authorError && (
                            <p id={authorErrorId} className="text-sm text-danger">
                                { authorError }
                            </p>
                        )
                    }
                </div>
            ) : (
                <div className="flex flex-col gap-1">
                    <label htmlFor={`${id}-sort`} className="text-sm text-soft-text">
                        { t("search.sortBy") }
                    </label>
                    <select id={`${id}-sort`} value={sort}
                            onChange={(e) => setSort(e.target.value as UserSortField)}
                            className={fieldClass}>
                        <option value="created_at">{ t("search.sortDate") }</option>
                        <option value="username">{ t("search.sortUsername") }</option>
                    </select>
                </div>
            )}
            
            <div className="flex flex-col gap-1">
                <label htmlFor={`${id}-order`} className="text-sm text-soft-text">
                    { t("search.order") }
                </label>
                <select id={`${id}-order`} value={order}
                        onChange={(e) => setOrder(e.target.value as SortOrder)}
                        className={fieldClass}>
                    <option value="desc">{ orderLabels.desc }</option>
                    <option value="asc">{ orderLabels.asc }</option>
                </select>
            </div>

            <div className="flex gap-2">
                <button type="submit" disabled={!canApply}
                        className="cursor-pointer rounded-md bg-cyan-400 px-4 py-2 text-sm
                                    font-medium text-white transition-colors hover:bg-cyan-300
                                    disabled:cursor-not-allowed disabled:opacity-50
                                    disabled:hover:bg-cyan-400">
                    { t("search.apply") }
                </button>
                <button type="button" onClick={handleClear}
                        className="cursor-pointer rounded-md bg-soft-text/20 px-4 py-2 text-sm
                                    font-medium transition-colors hover:bg-soft-text/30">
                    { t("search.clear") }
                </button>
            </div>

            { !isRangeValid && (
                <p id={errorId} role="alert" className="w-full text-sm text-danger">
                    { t("search.invalidRange") }
                </p>
            )}

        </form>
    )
}