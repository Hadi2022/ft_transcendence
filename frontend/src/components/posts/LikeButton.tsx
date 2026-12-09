import { useTranslation } from "react-i18next"
import { likePost, unlikePost, type PostLikeState } from "../../services/posts"
import { useRef, useState } from "react"
import { Heart } from "lucide-react"

type LikeButtonProps = {
    postId: string
    likeCount: number
    likedByMe: boolean | null
    onLikeChange: (like: PostLikeState) => void
}

export default function LikeButton({ postId, likeCount, likedByMe, onLikeChange } : LikeButtonProps) {
    const { t } = useTranslation()

    const [optimistic, setOptimistic] = useState<PostLikeState|null>(null)
    const [error, setError] = useState(false)
    const lock = useRef(false)

    const pending = optimistic !== null
    const shown = optimistic ?? { likeCount, likedByMe: likedByMe === true }
    const canLike = likedByMe !== null

    async function handleClick() {
        if (lock.current || !canLike) return
        lock.current = true

        const wasLiked = likedByMe === true
        setError(false)
        setOptimistic({
            likedByMe: !wasLiked,
            likeCount: Math.max(0, likeCount + (wasLiked ? -1 : 1))
        })

        try {
            const result = wasLiked ? await unlikePost(postId) : await likePost(postId)
            onLikeChange(result)
        } catch {
            setError(true)
        } finally {
            setOptimistic(null)
            lock.current = false
        }
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            <button type="button"
                    onClick={handleClick}
                    disabled={!canLike}
                    aria-pressed={shown.likedByMe}
                    aria-busy={pending}
                    aria-label={t("posts.like.button")}
                    className="rounded-full p-1 cursor-pointer transition-transform
                                motion-safe:active:scale-90
                                focus-visible:outline-2 focus-visible:outline-offset-2
                                focus-visible:outline-blue-400
                                disabled:cursor-not-allowed disabled:opacity-50"
                    >
                    <Heart aria-hidden="true"
                            className={shown.likedByMe ? "fill-danger text-danger" : ""} />
            </button>
            <span className="text-sm font-medium">
                { t("posts.like.count", { count: shown.likeCount}) }
            </span>
            { error && (
                <p role="alert" className="text-sm text-danger">{ t("posts.like.error") }</p>
            )}
        </div>
    )
}