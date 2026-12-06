import { useTranslation } from "react-i18next"
import { ApiError } from "../../../services/api"
import { useFriendRequests } from "../../../hooks/useFriendRequests"
import { useState } from "react"
import UserListItem from "../../../components/users/UserListItem"
import { acceptFriendRequest, declineFriendRequest } from "../../../services/friends"

type FriendRequestsListProps = {
    onAccepted?: () => void
}

function getActionErrorKey(err: unknown): string {
    if (err instanceof TypeError)
        return "friends.requests.network"
    if (err instanceof ApiError && err.status === 401)
        return "friends.requests.sessionExpired"
    return "friends.requests.error"
}

export default function FriendRequestsList({ onAccepted }: FriendRequestsListProps) {

    const { t } = useTranslation()
    const { result, retry, removeRequest } = useFriendRequests()

    const [processingId, setProcessingId] = useState<string|null>(null)
    const [actionError, setActionError] = useState<string|null>(null)

    async function handleAction(
        requestId: string,
        action: (id: string) => Promise<void>,
        onSuccess?: () => void
    ) {
        if (processingId) return

        setProcessingId(requestId)
        setActionError(null)

        try {
            await action(requestId)
            removeRequest(requestId)
            onSuccess?.()
        } catch (err) {
            if (err instanceof ApiError && err.status === 404)
                removeRequest(requestId)
            else
                setActionError(getActionErrorKey(err))
        } finally {
            setProcessingId(null)
        }
    }   

    if (result.status === "loading")
        return (
            <ul className="flex flex-col animate-pulse">
                {Array.from({ length: 2}, (_, index) => (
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
                <p className="text-sm text-danger">{ t("friends.requests.loadError") }</p>
                <button type="button"
                        onClick={retry}
                        className="rounded-md bg-soft-text/20 px-4 py-2
                                    text-sm font-medium hover:bg-soft-text/30
                                    transition-colors cursor-pointer">
                    { t("retry") }
                </button>
            </section>
        )

    return (
        <section className="flex flex-col gap-2">
            { actionError && (
                <p role="alert" className="text-sm text-danger">
                    { t(actionError) }
                </p>
            )}
            
            { result.requests.length === 0 ? (
                <p className="py-6 text-center text-soft-text">
                    { t("friends.requests.empty") }
                </p>
            ) : (
                <ul className="flex flex-col divide-y divide-soft-text/20">
                    { result.requests.map((request) => (
                        <UserListItem key={request.id}
                                        user={request.sender}
                                        actions={
                                            processingId === request.id ? (
                                                <span role="status" className="shrink-0 text-sm text-soft-text">
                                                    { t("friends.requests.processing") }
                                                </span>
                                            ) : (
                                                <div className="flex shrink-0 gap-2">
                                                <button type="button"
                                                        disabled={processingId !== null}
                                                        onClick={() => void handleAction(request.id, acceptFriendRequest, onAccepted)}
                                                        className="rounded-md bg-cyan-400 px-3 py-2 text-sm
                                                                    font-medium text-white hover:bg-cyan-300
                                                                    transition-colors cursor-pointer
                                                                    disabled:opacity-50 disabled:cursor-not-allowed">
                                                    { t("friends.controls.accept") }
                                                </button>
                                                <button type="button"
                                                        disabled={processingId !== null}
                                                        onClick={() => void handleAction(request.id, declineFriendRequest)}
                                                        className="rounded-md bg-soft-text/20 px-3 py-2 text-sm
                                                                    font-medium hover:bg-soft-text/30
                                                                    transition-colors cursor-pointer
                                                                    disabled:opacity-50 disabled:cursor-not-allowed">
                                                    { t("friends.controls.decline") }
                                                </button>
                                            </div>
                                            )
                                        } />
                    ))}
                </ul>
            )}
        </section>
    )

}