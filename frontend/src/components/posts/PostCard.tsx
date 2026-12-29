import { useTranslation } from "react-i18next"
import type { Post } from "../../services/posts"
import { Link } from "react-router"
import PostImage from "./PostImage"
import PostText from "./PostText"
import UserAvatar from "./UserAvatar"
import PostMenu from "./PostMenu"
import LikeButton from "./LikeButton"
import { MessageCircle } from "lucide-react"

type PostCardProps = {
    post: Post
    variant?: "feed" | "profile"
    isOwner?: boolean
    onPostUpdated?: (post: Post) => void
    onDeleted?: () => void
    onRefresh?: () => void
}

export default function PostCard({ post, variant = "feed", isOwner = false, onPostUpdated,
                                     onDeleted, onRefresh }: PostCardProps) {

    const { t, i18n } = useTranslation()
    const imageAlt = t("posts.view.imageAlt", { username: post.user.username })
    const isText = post.mediaType === "TEXT"

    if (variant === "profile")
        return (
            <Link to={`/posts/${post.id}`}
                    className="relative block overflow-hidden rounded-md
                                focus-visible:outline-2 focus-visible:outline-offset-2
                                focus-visible:outline-blue-400
								cursor-pointer transition-all duration-200 ease-out
								motion-safe:hover:scale-[0.96] hover:brightness-90
								motion-safe:active:scale-95">
                { isText ? (
                    <PostText
                        src={post.multimediaUrl}
                        originalFileName={post.originalFileName}
                        variant="profile"
                    />
                ) : (
                    <PostImage
                        src={post.thumbnailUrl ?? post.multimediaUrl}
                        alt={imageAlt}
                        className="aspect-square w-full object-cover"
                    />
                )}
                <span aria-hidden="true"
                        className="absolute bottom-1 left-1 flex items-center gap-1 rounded-full
                                    bg-black/60 px-2 py-0.5 text-xs text-white">
                    <MessageCircle className="size-3.5" />
                    { post.commentCount }
                </span>
                <span className="sr-only">
                    { t("posts.comments.count", { count: post.commentCount })}
                </span>
            </Link>
        )

    const createdDate = new Date(post.createdAt).toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "long",
        year: "numeric"
    })

    return (
        <article className="flex w-full min-w-0 flex-col overflow-hidden rounded-xl bg-surface">
            <header className="flex items-center gap-3 p-3">
                <UserAvatar src={post.user.avatarUrl} className="size-9" />
                <Link to={`/users/${post.user.username}`}
                    className="min-w-0 truncate font-semibold hover:underline">
                    { post.user.username }
                </Link>
                { isOwner && onDeleted && onPostUpdated && onRefresh && (
                    <PostMenu postId={post.id} caption={post.caption} 
                                onPostUpdated={onPostUpdated}
                                onDeleted={onDeleted}
                                onRefresh={onRefresh} />
                )}
            </header>

            { isText ? (
                <PostText
                    src={post.multimediaUrl}
                    originalFileName={post.originalFileName}
                    variant="feed"
                />
            ) : (
                <PostImage
                    src={post.multimediaUrl}
                    alt={imageAlt}
                    className="aspect-square w-full object-cover"
                />
            )}

            <div className="flex flex-col gap-2 p-3">
                <div className="flex flex-wrap items-center gap-4">
                    <LikeButton postId={post.id}
                                likeCount={post.likeCount}
                                likedByMe={post.likedByMe} />

                    <Link to={`/posts/${post.id}`}
                            className="flex items-center gap-1 rounded-md text-sm text-soft-text
                                        hover:text-text hover:underline
                                        focus-visible:outline-2 focus-visible:outline-offset-2
                                        focus-visible:outline-blue-400">
                        <MessageCircle aria-hidden="true" className="size-5" />
                        { t("posts.comments.count", { count: post.commentCount }) }
                    </Link>
                </div>
            
                { post.caption && (
                    <p className="whitespace-pre-line break-words">{ post.caption }</p>
                )}
                <time dateTime={post.createdAt} className="text-xs text-soft-text">
                    { createdDate }
                </time>
            </div>
        </article>
    )
}