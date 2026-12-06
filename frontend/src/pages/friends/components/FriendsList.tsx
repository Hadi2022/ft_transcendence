import { useTranslation } from "react-i18next"
import { ApiError } from "../../../services/api"
import { useFriendsList } from "../../../hooks/useFriendsList"
import { useState } from "react"
import { removeFriend, type Friend } from "../../../services/friends"
import UserListItem from "../../../components/users/UserListItem"
import PostsPagination from "../../../components/posts/PostsPagination"
import ConfirmDialog from "../../../components/ConfirmDialog"
import { usePresence } from "../../../hooks/usePresence"
import PresenceBadge from "../../../components/users/PresenceBadge"

const PAGE_SIZE = 20

function getRemoveErrorKey(err: unknown): string {
    if (err instanceof TypeError)
        return "friends.remove.network"
    if (err instanceof ApiError && err.status === 401)
        return "friends.remove.sessionExpired"
    return "friends.remove.error"
}

export default function FriendsList() {

    const { t } = useTranslation()

    const { getPresence } = usePresence()

    const {
        result, page,
        totalPages, isLoading,
        handleRetry, handlePageChange
    } = useFriendsList({ pageSize: PAGE_SIZE})

    const [friendToRemove, setFriendToRemove] = useState<Friend|null>(null)
    const [isRemoving, setIsRemoving] = useState(false)
    const [removeError, setRemoveError] = useState<string|null>(null)

    function openConfirm(friend: Friend) {
        setRemoveError(null)
        setFriendToRemove(friend)
    }

    async function handleRemove() {
        if (!friendToRemove || isRemoving) return

        setIsRemoving(true)
        setRemoveError(null)
        try {
            await removeFriend(friendToRemove.friendshipId)
            setFriendToRemove(null)
            handleRetry()
        } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
                setFriendToRemove(null)
                handleRetry()
            } else {
                setRemoveError(getRemoveErrorKey(err))
            }
        } finally {
            setIsRemoving(false)
        }
    }

    if (isLoading || result.status === "loading")
        return (
            <ul className="flex flex-col animate-pulse">
                {Array.from({ length: 5}, (_, index) => (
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
                <p className="text-sm text-danger">{ t("friends.loadError") }</p>
                <button type="button"
                        onClick={handleRetry}
                        className="rounded-md bg-soft-text/20 px-4 py-2
                                    text-sm font-medium hover:bg-soft-text/30
                                    transition-colors cursor-pointer">
                    { t("retry") }
                </button>
            </section>
        )

    if (result.friends.length === 0)
        return (
            <p className="py-10 text-center text-soft-text">
                { t("friends.empty") }
            </p>
        )

    return (
        <section>
            <ul className="flex flex-col divide-y divide-soft-text/20">
                { result.friends.map((friend) => (
                    <UserListItem key={friend.friendshipId}
                                    user={friend.user}
                                    avatarBadge={
                                        <PresenceBadge
                                            status={getPresence(friend.user.id)}
                                        />
                                    }
                                    actions={
                                        <button type="button"
                                            onClick={() => openConfirm(friend)}
                                            className="shrink-0 rounded-md
                                                        hover:bg-soft-text/30
                                                        bg-soft-text/20 px-3
                                                        py-2 text-sm font-medium
                                                        transition-colors cursor-pointer">
                                            { t("friends.remove.button") }
                                        </button>
                                    } />
                ))}
            </ul>

            <PostsPagination page={page} totalPages={totalPages}
                                onPageChange={handlePageChange} />

            <ConfirmDialog open={friendToRemove !== null}
                            title={t("friends.remove.title")}
                            message={t("friends.remove.confirm", { username: friendToRemove?.user.username})}
                            confirmLabel={isRemoving ? t("friends.remove.removing") : t("friends.remove.button")}
                            isPending={isRemoving}
                            error={removeError ? t(removeError) : null}
                            onConfirm={handleRemove}
                            onCancel={() => setFriendToRemove(null)} />
        </section>
    )
}