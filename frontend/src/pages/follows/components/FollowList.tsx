import { useTranslation } from "react-i18next"
import type { FollowListType } from "../../../services/users"
import { useFollowList } from "../../../hooks/useFollowList"
import UserListItem from "../../../components/users/UserListItem"
import PostsPagination from "../../../components/posts/PostsPagination"

const PAGE_SIZE = 20

type FollowListProps = {
    userId: string
    type: FollowListType
}

export default function FollowList({ userId, type }: FollowListProps) {

    const { t } = useTranslation()

    const {
        result, page,
        totalPages, isLoading,
        handleRetry, handlePageChange
    } = useFollowList({ userId, type, pageSize: PAGE_SIZE})

    if (isLoading || result.status === "loading")
        return (
            <ul className="flex flex-col animate-pulse">
                {Array.from({ length: 5 }, (_, index) => (
                    <li key={index} className="flex items-center gap-3 py-3">
                        <div className="size-12 rounded-full bg-soft-text/20" />
                        <div className="h-4 w-32 rounded bg-soft-text/20" />
                    </li>
                ))}
            </ul>
        )

    if (result.status === "error")
        return (
            <section className="flex flex-col items-center gap-4 py-10">
                <p className="text-sm text-danger">{ t("follows.loadError") }</p>
                <button type="button"
                        onClick={handleRetry}
                        className="rounded-md bg-soft-text/20 px-4 py-2
                                    text-sm font-medium hover:bg-soft-text/30
                                    transition-colors cursor-pointer">
                    { t("retry") }
                </button>
            </section>
        )

    if (result.users.length === 0)
        return (
            <p className="py-10 text-center text-soft-text">
                { t(`follows.empty.${type}`) }
            </p>
        )

    return (
        <section>
            <ul className="flex flex-col divide-y divide-soft-text/20">
                { result.users.map((user) => (
                    <UserListItem key={user.id} user={user} />
                ))}
            </ul>

            <PostsPagination 
                page={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}    
            />
        </section>
    )
}