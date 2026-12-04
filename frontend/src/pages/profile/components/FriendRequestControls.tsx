import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import type { ProfileRelation } from "./ProfileHeader"

export type FriendshipStatus =
    | "none"
    | "pending_sent"
    | "pending_received"
    | "accepted"

export type FriendInfo = {
    status: FriendshipStatus
    friendshipId: string | null
}

type FriendRequestControlsProps = {
    relation: ProfileRelation
    userId: string
    friendInfo: FriendInfo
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
    onSend,
    onAccept,
    onDecline,
    onRemove
}: FriendRequestControlsProps) {

    const { t } = useTranslation()

    const [pending, setPending] = useState(false)
    const [error, setError] = useState(false)
    const actionLock = useRef(false)

    const { status, friendshipId } = friendInfo

    async function runAction(
        action: (id: string) => Promise<void>,
        id: string
    ) {
        if (actionLock.current || relation !== "other")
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

    if (relation !== "other")
        return null

    return (
        <div className="flex flex-col gap-2"
             aria-busy={pending}>

            <div className="flex flex-wrap items-center
                            justify-center gap-3 sm:justify-start">

                {status === "none" && (
                    <button
                        type="button"
                        className={primaryButton}
                        disabled={pending}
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
                            disabled={pending}
                            onClick={() => void runAction(
                                onAccept, friendshipId
                            )}>
                            {t("friends.controls.accept")}
                        </button>

                        <button
                            type="button"
                            className={secondaryButton}
                            disabled={pending}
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
                            disabled={pending}
                            onClick={() => void runAction(
                                onRemove, friendshipId
                            )}>
                            {t("friends.remove.button")}
                        </button>
                    </>
                )}

            </div>

            {pending && (
                <p role="status" className="text-sm text-soft-text">
                    {t("friends.controls.processing")}
                </p>
            )}

            {error && (
                <p role="alert" className="text-sm text-danger">
                    {t("friends.controls.error")}
                </p>
            )}

        </div>
    )
}
