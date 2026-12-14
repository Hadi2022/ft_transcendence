import { useTranslation } from "react-i18next"
import UserAvatar from "../posts/UserAvatar"
import { Link } from "react-router"
import { Trash2 } from "lucide-react"
import type { Comment } from "../../services/comments"

type CommentItemProps = {
    comment: Comment
    canDelete: boolean
    onDelete: () => void
}

export default function CommentItem({ comment, canDelete, onDelete }: CommentItemProps) {

    const { t, i18n } = useTranslation()

    const createdDate = new Date(comment.createdAt).toLocaleString(i18n.language, {
        dateStyle: "medium",
        timeStyle: "short"
    })

    return (
        <li className="flex gap-3">
            <UserAvatar src={comment.author.avatarUrl} className="size-8" />

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <Link to={`/users/${comment.author.username}`}
                            className="truncate text-sm font-semibold hover:underline">
                            { comment.author.username }
                    </Link>

                    <time dateTime={comment.createdAt}
                            className="shrink-0 text-xs text-soft-text">
                        { createdDate }
                    </time>

                    { canDelete && (
                            <button type="button"
                                    onClick={onDelete}
                                    aria-label={ t("posts.comments.delete") }
                                className="ml-auto rounded-full p-1 text-soft-text
                                            hover:text-danger transition-colors cursor-pointer
                                            focus-visible:outline-2 focus-visible:outline-offset-2
                                            focus-visible:outline-blue-400">
                                <Trash2 aria-hidden="true" className="size-4" />
                            </button>
                    )}
                </div>
                <p className="whitespace-pre-line break-words text-sm">
                    { comment.content }
                </p>
            </div>
        </li>
    )
}