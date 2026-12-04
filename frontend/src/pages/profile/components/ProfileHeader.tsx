import { useTranslation } from "react-i18next"
import type { UserProfile } from "../../../services/auth"
import { Link } from "react-router"
import type { ReactNode } from "react"
import type { FollowState } from "../../../hooks/useFollow"

const DEFAULT_AVATAR = "/img/default-avatar.svg"

export type ProfileRelation = "own" | "other" | "guest"

type ProfileHeaderProps = {
    profile: UserProfile
    relation: ProfileRelation
    followState: FollowState
    followPending: boolean
    followSyncing: boolean
    followError: boolean
    onToggleFollow: () => Promise<void>
    onRetryFollow: () => void
    friendControls?: ReactNode
}

export default function ProfileHeader({
    profile,
    relation,
    followState,
    followPending,
    followSyncing,
    followError,
    onToggleFollow,
    onRetryFollow,
    friendControls
}: ProfileHeaderProps)
{

    const { t, i18n } = useTranslation()

    const isFollowing =
        followState.status === "ready"
            ? followState.info.isFollowing
            : null

    const canFollow =
        relation === "other" &&
        followState.status === "ready" &&
        isFollowing !== null &&
        !followPending &&
        !followSyncing

    const counts = followState.status === "ready" ? followState.info : null

    const joinedDate = new Date(profile.createdAt).toLocaleDateString(i18n.language, {
        month: "long",
        year: "numeric"
    })

    return (
        <section className="flex flex-col items-center gap-6 text-center
                            sm:flex-row sm:items-start sm:gap-10 sm:text-left">
            <img src={profile.avatarUrl ?? DEFAULT_AVATAR} 
                    alt={t("profile.avatarAlt", {username: profile.username})} 
                    onError={(e) => {
                        if (!e.currentTarget.src.endsWith(DEFAULT_AVATAR))
                            e.currentTarget.src = DEFAULT_AVATAR
                    }}
                    className="size-24 sm:size-36 shrink-0 rounded-full
                                object-cover bg-surface"
                    />
            <div className="flex w-full min-w-0 flex-col items-center
                            gap-3 sm:items-start">
                <h2 className="text-2xl font-semibold break-all">{profile.username}</h2>
                { profile.name && (
                    <p className="font-medium">
                        { profile.name }
                    </p>
                )}
                { profile.biography && (
                    <p className="max-w-prose whitespace-pre-line
                                    break-words text-soft-text">
                        { profile.biography }
                    </p>
                )}

                <p className="text-sm text-soft-text">{ t("profile.joined", { date: joinedDate }) }</p>

                <p className="flex gap-4 text-sm">
                    <Link to={`/users/${profile.username}/followers`} className="hover:underline">
                        <strong className="font-semibold">{counts?.followersCount ?? "-"}</strong>{" "}
                        { t("profile.followers", {count: counts?.followersCount ?? 0 })}
                    </Link>
                    <Link to={`/users/${profile.username}/following`} className="hover:underline">
                        <strong className="font-semibold">{counts?.followingCount ?? "-"}</strong>{" "}
                        { t("profile.following", {count: counts?.followingCount ?? 0 })}
                    </Link>
                </p>
                
                {
                    relation === "own" && (
                        <div className="flex flex-wrap gap-3">
                            <Link to="/settings/profile"
                                    className="rounded-md bg-soft-text/20 px-4 py-2
                                                text-sm font-medium hover:bg-soft-text/30
                                                transition-colors">
                                { t("profile.editProfile") }
                            </Link>
                            <Link to="/friends"
                                    className="rounded-md bg-soft-text/20 px-4 py-2
                                                text-sm font-medium hover:bg-soft-text/30
                                                transition-colors">
                                { t("friends.title") }
                            </Link>
                        </div>
                    )
                }

                {
                    relation === "other" && (
                        <div className="flex flex-wrap items-center
                                        justify-center gap-3 sm:justify-start">
                            {
                                followState.status === "error" ? (
                                    <>
                                        <p role="alert" className="text-sm text-danger">
                                            { t("profile.followLoadError") }
                                        </p>
                                        <button
                                            type="button"
                                            onClick={onRetryFollow}
                                            disabled={followPending || followSyncing}
                                            className="rounded bg-soft-text/20 px-4 py-2
                                                        hover:bg-soft-text/30 cursor-pointer
                                                        disabled:opacity-50
                                                        disabled:cursor-not-allowed">
                                            { t("retry") }
                                        </button>
                                    </>
                                ) : (
                                    <button type="button"
                                            disabled={!canFollow}
                                            onClick={() => void onToggleFollow()}
                                            className="rounded-md bg-cyan-400 px-6 py-2 text-sm
                                                        font-medium text-white hover:bg-cyan-300
                                                        transition-colors cursor-pointer
                                                        disabled:opacity-50
                                                        disabled:cursor-not-allowed">
                                        {
                                            followState.status === "loading" || followPending || followSyncing
                                                ? t("profile.followLoading")
                                                : isFollowing === true
                                                    ? t("profile.unfollow")
                                                    : t("profile.follow")
                                        }
                                    </button>
                                )
                            }

                            {
                                followError && (
                                    <p role="alert" className="text-sm text-danger">
                                        { t("profile.followError") }
                                    </p>
                                )
                            }

                            {friendControls}
                        </div>
                    )
                }
            </div>
            
        </section>
    )

}