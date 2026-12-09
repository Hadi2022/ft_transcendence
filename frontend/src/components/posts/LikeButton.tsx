import { useTranslation } from "react-i18next"
import { useState } from "react"
import { Heart } from "lucide-react"
import { useNavigate } from "react-router"
import { usePostLikes } from "../../hooks/usePostLikes"

type LikeButtonProps = {
    postId: string
    likeCount: number
    likedByMe: boolean | null
}

export default function LikeButton({ postId, likeCount, likedByMe } : LikeButtonProps) {
    
    const { t } = useTranslation()

    const navigate = useNavigate()
    const { isPending, toggleLike } = usePostLikes()
    const [errorKey, setErrorKey] = useState<string|null>(null)

    const pending = isPending(postId)

    async function handleClick() {
        if (likedByMe === null) {
            navigate("/login")
            return
        }
        setErrorKey(null)
        setErrorKey(await toggleLike(postId, likedByMe))
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            <button type="button"
                    onClick={handleClick}
                    disabled={pending}
                    aria-pressed={likedByMe === true}
                    aria-busy={pending}
                    aria-label={t("posts.like.button")}
                    className="rounded-full p-1 cursor-pointer transition-transform
                                    motion-safe:active:scale-90 focus-visible:outline-2
                                    focus-visible:outline-offset-2 focus-visible:outline-blue-400
                                    disabled:cursor-not-allowed disabled:opacity-50">
                <Heart aria-hidden="true"
                        className={likedByMe ? "fill-danger text-danger" : ""} />
            </button>
            <span className="text-sm font-medium">
                { t("posts.like.count", { count: likeCount }) }
            </span>
            { errorKey && (
                <p role="alert" className="text-sm text-danger">{ t(errorKey) }</p>
            )}
        </div>
    )
}