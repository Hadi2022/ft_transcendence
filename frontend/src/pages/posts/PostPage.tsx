import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useOutletContext, useParams } from "react-router";
import { getPostById, type Post } from "../../services/posts";
import { ApiError } from "../../services/api";
import PostMenu from "../../components/posts/PostMenu";
import PostText from "../../components/posts/PostText";
import type { MainLayoutContext } from "../../layouts/MainLayout";
import LikeButton from "../../components/posts/LikeButton";
import { usePostLikes } from "../../hooks/usePostLikes";
import CommentsSection from "../../components/comments/CommentsSection";
import { usePostCommentCounts } from "../../hooks/usePostCommentCounts";

const DEFAULT_AVATAR = "/img/default-avatar.svg"

type PostResult =
    | { id: string, status: "ready", post: Post }
    | { id: string, status: "notFound" }
    | { id: string, status: "error" }

export default function PostPage() {
    const { t, i18n } = useTranslation()
    const { id } = useParams()
    const location = useLocation()

    const navigate = useNavigate()
    const [justCreated] = useState(
        () => (location.state as {created?: boolean} | null)?.created === true
    )
    const [failedImageUrl, setFailedImageUrl] = useState<string|null>(null)
    const [result, setResult] = useState<PostResult|null>(null)
    const lastRequest = useRef(0)

    const { myUsername } = useOutletContext<MainLayoutContext>()

    useEffect(() => {
        if (justCreated)
            navigate(location.pathname, {replace: true, state: null})
    }, [justCreated, location.pathname, navigate])

    const { subscribe, getVersion, withLatestLike } = usePostLikes()

    useEffect(() => subscribe(event => {
        setResult(prev => {
            if (prev?.status !== "ready" || prev.post.id !== event.postId) return prev
            return event.type === "updated"
                ? { ...prev, post: { ...prev.post, ...event.like } }
                : { id: prev.id, status: "notFound" }
        })
    }), [subscribe])

    const {
        subscribe: subscribeCommentCounts,
        getVersion: getCommentCountVersion,
        withLatestCommentCount
    } = usePostCommentCounts()

    useEffect(() => subscribeCommentCounts(event => {
        setResult(prev => 
            prev?.status !== "ready" || prev.post.id !== event.postId
                || prev.post.commentCount === event.commentCount
            ? prev
            : { ...prev, post: { ...prev.post, commentCount: event.commentCount } }
        )
    }), [subscribeCommentCounts])

    const loadPost = useCallback((postId: string) => {
        const requestId = ++lastRequest.current
        const since = getVersion()
        const commentSince = getCommentCountVersion()
        
        getPostById(postId)
            .then((post) => {
                if (requestId !== lastRequest.current) return
                setResult({ id: postId, status: "ready", post: withLatestCommentCount(withLatestLike(post, since), commentSince) })
            })
            .catch((err: unknown) => {
                if (requestId !== lastRequest.current) return
                if (err instanceof ApiError && (err.status === 404 || err.status === 400))
                    setResult({ id: postId, status: "notFound" })
                else
                    setResult({ id: postId, status: "error" })
            })
    }, [getVersion, withLatestLike, getCommentCountVersion, withLatestCommentCount])

    useEffect(() => {
        if (!id) return
        loadPost(id)

        return () => {
            lastRequest.current += 1
        }
    }, [id, loadPost])

    function handleRetry() {
        if (!id) return
        setResult(null)
        loadPost(id)
    }

    if (!result || result.id !== id)
        return (
            <div className="mx-auto grid w-full max-w-4xl animate-pulse gap-6
                            md:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="aspect-square w-full rounded-lg bg-soft-text/20" />
                <div className="flex flex-col gap-4 rounded-xl bg-surface p-4">
                    <div className="flex items-center gap-3">
                        <div className="size-10 rounded-full bg-soft-text/20" />
                        <div className="h-4 w-32 rounded bg-soft-text/20" />
                    </div>
                    <div className="h-4 w-2/3 rounded bg-soft-text/20" />
                </div>
            </div>
        )

    if (result.status === "notFound")
        return (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
                <h2 className="text-xl font-semibold">{ t("posts.view.notFoundTitle") }</h2>
                <p className="text-soft-text">{ t("posts.view.notFoundText") }</p>
                <Link to="/" className="text-primary hover:underline">{ t("posts.view.backHome") }</Link>
            </div>
        )
    
    if (result.status === "error")
        return (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
                <p className="text-sm text-danger">{ t("posts.view.loadError") }</p>
                <button onClick={handleRetry}
                        className="rounded-md bg-soft-text/20 px-4 py-2 text-sm font-medium
                                   hover:bg-soft-text/30 transition-colors cursor-pointer">
                    { t("retry") }
                </button>
            </div>
        )

    const { post } = result
    const createdDate = new Date(post.createdAt).toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "long",
        year: "numeric"
    })

    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
            { justCreated && (
                <p role="status" className="rounded-md bg-success/10 px-4
                                            py-2 text-sm text-success">
                    { t("posts.view.created") }
                </p>
            )}

            <article className="grid gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
                { /* Post media */ }
                { post.mediaType === "TEXT" ? (
                    <PostText
                        src={post.multimediaUrl}
                        originalFileName={post.originalFileName}
                        variant="detail"
                    />
                ) : (
                    <div className="flex aspect-square w-full items-center justify-center
                                    overflow-hidden rounded-lg bg-transcendence">
                        { failedImageUrl === post.multimediaUrl ? (
                            <div className="flex aspect-square w-full flex-col items-center
                                            justify-center gap-3 rounded-lg bg-surface text-soft-text">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                    strokeWidth="1.5" className="size-10" aria-hidden="true">
                                    <rect x="3" y="4" width="18" height="16" rx="2" />
                                    <circle cx="9" cy="10" r="2" />
                                    <path d="m21 16-5-5-9 9" />
                                </svg>
                                <p className="text-sm">{ t("posts.view.imageError") }</p>
                            </div>
                        ) : (
                            <img src={post.multimediaUrl}
                                alt={ t("posts.view.imageAlt", { username: post.user.username }) }
                                onError={() => setFailedImageUrl(post.multimediaUrl)}
                                className="block size-full object-contain" />
                        )}
                    </div>
                )}

                { /* Side panel */ }
                <aside className="flex min-w-0 flex-col gap-4 rounded-xl bg-surface p-4 md:max-h-[80vh]">
                    <header className="flex items-center gap-3">
                        <img src={post.user.avatarUrl ?? DEFAULT_AVATAR} alt=""
                            onError={(e) => {
                                if (!e.currentTarget.src.endsWith(DEFAULT_AVATAR))
                                    e.currentTarget.src = DEFAULT_AVATAR
                            }}
                            className="size-10 shrink-0 rounded-full object-cover bg-transcendence" />
                        <div className="min-w-0">
                            <Link to={`/users/${post.user.username}`}
                                className="block truncate font-semibold hover:underline">
                                { post.user.username }
                            </Link>
                            <time dateTime={post.createdAt} className="text-xs text-soft-text">
                                { createdDate }
                            </time>
                        </div>
                        { post.user.username === myUsername && (
                            <PostMenu postId={post.id} caption={post.caption}
                                        onPostUpdated={(updated) => setResult(prev =>
                                            prev?.status === "ready" && prev.id === updated.id
                                            ? { ...prev, post: { ...prev.post, caption: updated.caption, updatedAt: updated.updatedAt } }
                                            : prev
                                        )}
                                        onDeleted={() => navigate(`/users/${post.user.username}`, { replace: true })}
                                        onRefresh={handleRetry} />
                        )}
                    </header>

                    { post.caption && (
                        <p className="whitespace-pre-line break-words">{ post.caption }</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4">
                        <LikeButton postId={post.id}
                                    likeCount={post.likeCount}
                                    likedByMe={post.likedByMe} />
                        <p className="text-sm text-soft-text">
                            { t("posts.comments.count", { count: post.commentCount }) }
                        </p>
                    </div>

                    <CommentsSection key={post.id}
                                        postId={post.id}
                                        myUsername={myUsername} />

                </aside>
            </article>
        </div>
    )
}