import { useTranslation } from "react-i18next"
import { ApiError } from "../../services/api"
import { useId, useRef, useState, type SubmitEvent } from "react"
import { createCommentSchema } from "@transcendence/shared/schemas/comment"
import { createComment } from "../../services/comments"


const COMMENT_MAX_LENGTH = 500

function getCreateErrorKey(err: unknown): string {
    if (err instanceof TypeError)
        return "posts.comments.network"
    if (!(err instanceof ApiError))
        return "posts.comments.createError"
    if (err.status === 401)
        return "posts.comments.sessionExpired"
    if (err.status === 404)
        return "posts.comments.postNotFound"
    if (err.status === 400)
        return "posts.comments.invalid"
    return "posts.comments.createError"
}

type CommentFormProps = {
    postId: string
    onCreated: () => void
}

export default function CommentForm({ postId, onCreated }: CommentFormProps) {

    const { t } = useTranslation()
    const inputId = useId()
    const counterId = useId()
    const pendingRef = useRef(false)

    const [content, setContent] = useState("")
    const [isSending, setIsSending] = useState(false)
    const [error, setError] = useState<string|null>(null)

    const length = Array.from(content.trim()).length
    const isValid = createCommentSchema.safeParse({ content }).success
    const isTooLong = length > COMMENT_MAX_LENGTH

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (pendingRef.current || !isValid) return

        pendingRef.current = true
        setIsSending(true)
        setError(null)

        try {
            await createComment(postId, content)
            setContent("")
            onCreated()
        } catch (err) {
            setError(getCreateErrorKey(err))
        } finally {
            pendingRef.current = false
            setIsSending(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <label htmlFor={inputId} className="sr-only">
                { t("posts.comments.label") }
            </label>

            <textarea
                id={inputId}
                value={content}
                readOnly={isSending}
                onChange={(e) => setContent(e.target.value)}
                rows={2}
                placeholder={ t("posts.comments.placeholder") }
                aria-describedby={counterId}
                aria-invalid={isTooLong}
                className="w-full resize-y rounded-md bg-white px-3 py-2 text-zinc-800
                            focus-visible:outline-2 focus-visible:outline-offset-2
                            focus-visible:outline-blue-400" />
            
            <div className="flex items-center justify-between gap-3">
                <p id={counterId} className={`text-xs ${isTooLong ? "text-danger" : "text-soft-text"}`}>
                    { length } / { COMMENT_MAX_LENGTH }
                </p>

                <button type="submit"
                        disabled={!isValid || isSending}
                        aria-busy={isSending}
                        className="rounded-md bg-cyan-400 px-4 py-2 text-sm font-medium text-white
                                    hover:bg-cyan-300 transition-colors cursor-pointer
                                    disabled:opacity-50 disabled:cursor-not-allowed
                                    disabled:hover:bg-cyan-400">
                    { isSending ? t("posts.comments.sending") : t("posts.comments.send") }
                </button>
            </div>

            { error && (
                <p role="alert" className="text-sm text-danger">{ t(error) }</p>
            )}

        </form>
    )
        
}