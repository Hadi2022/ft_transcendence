import { useTranslation } from "react-i18next"
import { ApiError } from "../../services/api"
import { useId, useRef, useState } from "react"
import { useComments } from "../../hooks/useComments"
import { deleteComment, type Comment } from "../../services/comments"
import CommentItem from "./CommentItem"
import PostsPagination from "../posts/PostsPagination"
import CommentForm from "./CommentForm"
import ConfirmDialog from "../ConfirmDialog"
import { usePostCommentCounts } from "../../hooks/usePostCommentCounts"

function getDeleteErrorKey(err: unknown): string {
    if (err instanceof TypeError)
        return "posts.comments.network"
    if (err instanceof ApiError && err.status === 401)
        return "posts.comments.sessionExpired"
    return "posts.comments.deleteError"
}

type CommentsSectionProps = {
    postId: string
    myUsername: string | null
    onCountChange: (count: number) => void
}

export default function CommentsSection({ postId, myUsername, onCountChange }: CommentsSectionProps) {
    
    const { t } = useTranslation()
    const headingId = useId()

    const { result, page, totalPages, isLoading, goToPage, retry, reload, reloadLast } = useComments(postId, onCountChange)
    const { refreshCommentCount } = usePostCommentCounts()

    const [toDelete, setToDelete] = useState<Comment|null>(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState<string|null>(null)
    const deletingRef = useRef(false)

    function handleCreated() {
        reloadLast()
        void refreshCommentCount(postId)
    }

    function handleAskDelete(comment: Comment) {
        setDeleteError(null)
        setToDelete(comment)
    }

    function handleCancelDelete() {
        setToDelete(null)
        setDeleteError(null)
    }

    async function handleConfirmDelete() {
        if (!toDelete || deletingRef.current) return

        deletingRef.current = true
        setIsDeleting(true)
        setDeleteError(null)

        try {
            await deleteComment(postId, toDelete.id)
            setToDelete(null)
            reload()
            void refreshCommentCount(postId)
        } catch (err) {
            if (err instanceof ApiError && err.status === 404) {
                setToDelete(null)
                reload()
                void refreshCommentCount(postId)
            } else {
                setDeleteError(getDeleteErrorKey(err))
            }
        } finally {
            deletingRef.current = false
            setIsDeleting(false)
        }
    }

    function renderList() {
        if (isLoading || result.status === "loading")
                return (
                    <div role="status" className="flex flex-col gap-4 animate-pulse">
                        <span className="sr-only">{ t("posts.comments.loading") }</span>
                        { Array.from({ length: 3 }, (_, index) => (
                            <div key={index} aria-hidden="true" className="flex gap-3">
                                <div className="size-8 shrink-0 rounded-full bg-soft-text/20" />
                                <div className="h-10 flex-1 rounded-md bg-soft-text/20" />
                            </div>
                        ))}
                    </div>
                )

        if (result.status === "error")
            return (
                <div className="flex flex-col items-start gap-2">
                    <p className="text-sm text-danger">{ t("posts.comments.loadError") }</p>
                    <button type="button" onClick={retry}
                            className="rounded-md bg-soft-text/20 px-4 py-2 text-sm
                                        font-medium hover:bg-soft-text/30
                                        transition-colors cursor-pointer">
                        { t("retry") }
                    </button>
                </div>
            )

        if (result.comments.length === 0)
            return <p className="text-sm text-soft-text">{ t("posts.comments.empty") }</p>

        return (
            <>
                <ol className="flex flex-col gap-4">
                    { result.comments.map(comment => (
                        <CommentItem key={comment.id}
                                        comment={comment}
                                        canDelete={comment.author.username === myUsername}
                                        onDelete={() => handleAskDelete(comment)} />
                    ))}
                </ol>
                <PostsPagination page={page} totalPages={totalPages} onPageChange={goToPage} />
            </>
        )
    }

    return (
        <section aria-labelledby={headingId} className="flex min-h-0 flex-1 flex-col gap-4">
            <h2 id={headingId} className="text-sm font-semibold uppercase tracking-wide">
                { t("posts.comments.title") }
            </h2>

            <div className="min-h-0 flex-1 overflow-y-auto">
                { renderList() }
            </div>

            <CommentForm postId={postId} onCreated={handleCreated} />

            <ConfirmDialog 
                open={toDelete !== null}
                title={ t("posts.comments.deleteTitle") }
                message={ t("posts.comments.deleteConfirm") }
                confirmLabel={ isDeleting ? t("posts.comments.deleting") : t("posts.comments.delete") }
                isPending={isDeleting}
                error={ deleteError ? t(deleteError) : null }
                onConfirm={handleConfirmDelete}
                onCancel={handleCancelDelete}
            />
        </section>
    )
}