import { updatePostSchema } from "@transcendence/shared/schemas/post"
import { useEffect, useId, useRef, useState, type SubmitEvent } from "react"
import { useTranslation } from "react-i18next"
import { ApiError } from "../../services/api"

const CAPTION_MAX_LENGTH = 400

function getEditErrorKey(err: unknown) : string {
    if (err instanceof TypeError)
        return "posts.edit.network"
    if (!(err instanceof ApiError))
        return "posts.edit.saveError"
    if (err.status === 401)
        return "posts.edit.sessionExpired"
    if (err.status === 403)
        return "posts.edit.forbidden"
    if (err.status === 404)
        return "posts.edit.notFound"
    if (err.details.caption)
        return "posts.edit.invalidCaption"
    return "posts.edit.saveError"
}

type EditCaptionDialogProps = {
    initialCaption: string | null
    onSave: (caption: string | null) => Promise<void>
    onClose: () => void
}

export default function EditCaptionDialog({ initialCaption, onSave, onClose }:
    EditCaptionDialogProps
) {
    const { t } = useTranslation()
    const titleId = useId()
    const captionId = useId()
    const counterId = useId()
    const dialogRef = useRef<HTMLDialogElement>(null)

    const [caption, setCaption] = useState(initialCaption ?? "")
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState<string|null>(null)

    useEffect(() => {
        const dialog = dialogRef.current
        if (dialog && !dialog.open) dialog.showModal()
    }, [])

    const trimmed = caption.trim()
    const newCaption = trimmed === "" ? null : trimmed
    const hasChanged = newCaption !== initialCaption

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!hasChanged || isSaving) return

        if (!updatePostSchema.safeParse({ caption: newCaption }).success) {
            setError("posts.edit.invalidCaption")
            return
        }
        setIsSaving(true)
        setError(null)
        try {
            await onSave(newCaption)
            onClose()
        } catch (err) {
            setError(getEditErrorKey(err))
            setIsSaving(false)
        }
    }

    return (
        <dialog ref={dialogRef}
                aria-labelledby={titleId}
                onCancel={(e) => {
                    e.preventDefault()
                    if (!isSaving) onClose()
                }}
                className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl
                            bg-surface p-6 text-text backdrop:bg-black/60">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <h2 id={titleId} className="text-lg font-semibold">{ t("posts.edit.title") }</h2>

                <div className="space-y-1">
                    <label htmlFor={captionId}
                            className="block text-sm font-semibold uppercase tracking-wide">
                        { t("posts.create.caption") }
                    </label>

                    <textarea id={captionId}
                                value={caption}
                                disabled={isSaving}
                                onChange={(e) => setCaption(e.target.value)}
                                maxLength={CAPTION_MAX_LENGTH}
                                rows={4}
                                placeholder={ t("posts.create.captionPlaceholder") }
                                aria-describedby={counterId}
                                className="w-full resize-y rounded-md bg-white px-3
                                            py-2 text-zinc-800 focus:outline-none" />

                    <p id={counterId}
                        className={`text-right text-xs ${caption.length >= CAPTION_MAX_LENGTH
                                        ? "text-danger" : "text-soft-text"}`}>
                        { caption.length } / { CAPTION_MAX_LENGTH }
                    </p>
                </div>

                { error && (
                    <p role="alert" className="text-sm text-danger">{ t(error) }</p>
                )}

                <div className="flex justify-end gap-3">
                    <button type="button" onClick={onClose} disabled={isSaving}
                            className="rounded-md bg-soft-text/20 px-4 py-2 text-sm font-medium
                                        hover:bg-soft-text/30 transition-colors cursor-pointer
                                        disabled:opacity-50 disabled:cursor-not-allowed">
                        { t("cancel") }
                    </button>
                    <button type="submit" disabled={!hasChanged || isSaving}
                            className="rounded-md bg-cyan-400 px-4 py-2 text-sm font-medium text-white
                                        hover:bg-cyan-300 transition-colors cursor-pointer
                                        disabled:opacity-50 disabled:cursor-not-allowed
                                        disabled:hover:bg-cyan-400">
                        { isSaving ? t("posts.edit.saving") : t("posts.edit.save") }
                    </button>
                </div>
            </form>
        </dialog>
    )
}