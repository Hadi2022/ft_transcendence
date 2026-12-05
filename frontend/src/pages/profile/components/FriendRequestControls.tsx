import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import type { ProfileRelation } from "./ProfileHeader"
import type { FriendInfo } from "../../../services/friends"
import ConfirmDialog from "../../../components/ConfirmDialog"
import { ApiError } from "../../../services/api"

type FriendRequestControlsProps = {
    relation: ProfileRelation
    userId: string
    friendInfo: FriendInfo
    disabled?: boolean
    username: string
    onRefresh: () => void
    onSend: (userId: string) => Promise<void>
    onAccept: (friendshipId: string) => Promise<void>
    onDecline: (friendshipId: string) => Promise<void>
    onRemove: (friendshipId: string) => Promise<void>
}

const primaryButton =
    "rounded-md bg-cyan-400 px-6 py-2 text-sm " +
    "font-medium text-white hover:bg-cyan-300 " +
    "transition-colors cursor-pointer " +
    "disabled:opacity-50 disabled:cursor-not-allowed"

const secondaryButton =
    "rounded-md bg-soft-text/20 px-4 py-2 text-sm " +
    "font-medium hover:bg-soft-text/30 " +
    "transition-colors cursor-pointer " +
    "disabled:opacity-50 disabled:cursor-not-allowed"

export default function FriendRequestControls({
    relation,
    userId,
    friendInfo,
    disabled = false,
    username,
    onRefresh,
    onSend,
    onAccept,
    onDecline,
    onRemove
}: FriendRequestControlsProps) {

    const { t } = useTranslation()

    const [pending, setPending] = useState(false)
    const [error, setError] = useState(false)
    const actionLock = useRef(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [removeError, setRemoveError] = useState<string | null>(null)

    const { status, friendshipId } = friendInfo

    const isBusy = pending || disabled

    async function runAction(
        action: (id: string) => Promise<void>,
        id: string
    ) {
        if (actionLock.current || disabled || relation !== "other")
            return

        actionLock.current = true
        setPending(true)
        setError(false)

        try {
            await action(id)
        } catch {
            setError(true)
        } finally {
            actionLock.current = false
            setPending(false)
        }
    }

    function openRemoveConfirm() {
        if (isBusy || actionLock.current)
            return

        setError(false)
        setRemoveError(null)
        setConfirmOpen(true)
    }

    function closeRemoveConfirm() {
        if (isBusy || actionLock.current)
            return

        setConfirmOpen(false)
        setRemoveError(null)
    }

    async function confirmRemove() {
        if (
            actionLock.current ||
            isBusy ||
            relation !== "other" ||
            status !== "accepted" ||
            !friendshipId
        ) {
            return
        }

        actionLock.current = true
        setPending(true)
        setRemoveError(null)

        try {
            await onRemove(friendshipId)
            setConfirmOpen(false)

        } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
                setConfirmOpen(false)
                onRefresh()
            } else if (err instanceof ApiError && err.status === 401) {
                setRemoveError("friends.remove.sessionExpired")
            } else if (err instanceof TypeError) {
                setRemoveError("friends.remove.network")
            } else {
                setRemoveError("friends.remove.error")
            }

        } finally {
            actionLock.current = false
            setPending(false)
        }
    }

    if (relation !== "other")
        return null

    return (
        <div className="flex flex-col gap-2"
             aria-busy={isBusy}>

            <div className="flex flex-wrap items-center
                            justify-center gap-3 sm:justify-start">

                {status === "none" && (
                    <button
                        type="button"
                        className={primaryButton}
                        disabled={isBusy}
                        onClick={() => void runAction(onSend, userId)}>
                        {t("friends.controls.send")}
                    </button>
                )}

                {status === "pending_sent" && (
                    <span className="text-sm text-soft-text">
                        {t("friends.controls.pending")}
                    </span>
                )}

                {status === "pending_received" && friendshipId && (
                    <>
                        <button
                            type="button"
                            className={primaryButton}
                            disabled={isBusy}
                            onClick={() => void runAction(
                                onAccept, friendshipId
                            )}>
                            {t("friends.controls.accept")}
                        </button>

                        <button
                            type="button"
                            className={secondaryButton}
                            disabled={isBusy}
                            onClick={() => void runAction(
                                onDecline, friendshipId
                            )}>
                            {t("friends.controls.decline")}
                        </button>
                    </>
                )}

                {status === "accepted" && friendshipId && (
                    <>
                        <span className="text-sm font-medium">
                            {t("friends.controls.accepted")}
                        </span>

                        <button
                            type="button"
                            className={secondaryButton}
                            disabled={isBusy}
                            onClick={openRemoveConfirm}>
                            {t("friends.remove.button")}
                        </button>
                    </>
                )}

            </div>

            {isBusy && (
                <p role="status" className="text-sm text-soft-text">
                    {t("friends.controls.processing")}
                </p>
            )}

            {error && (
                <p role="alert" className="text-sm text-danger">
                    {t("friends.controls.error")}
                </p>
            )}

            <ConfirmDialog
                open={
                    confirmOpen &&
                    status === "accepted" &&
                    friendshipId !== null
                }
                title={t("friends.remove.title")}
                message={t("friends.remove.confirm", { username })}
                confirmLabel={
                    isBusy
                        ? t("friends.remove.removing")
                        : t("friends.remove.button")
                }
                isPending={isBusy}
                error={removeError ? t(removeError) : null}
                onConfirm={() => void confirmRemove()}
                onCancel={closeRemoveConfirm}
            />
        </div>
    )
}
