import { useEffect, useRef, useState } from "react"
import { Link, useOutletContext, useParams } from "react-router"
import { getUserByUsername } from "../../services/users"
import { ApiError } from "../../services/api"
import type { UserProfile } from "../../services/auth"
import ProfileSkeleton from "./components/ProfileSkeleton"
import { useTranslation } from "react-i18next"
import ProfileHeader, { type ProfileRelation } from "./components/ProfileHeader"
import ProfilePosts from "./components/ProfilePosts"
import type { MainLayoutContext } from "../../layouts/MainLayout"
import { useFollow } from "../../hooks/useFollow"
import { useFriendship } from "../../hooks/useFriendship"
import FriendRequestControls from "./components/FriendRequestControls"

type ProfileResult =
    | { username: string, status: "ready", profile: UserProfile }
    | { username: string, status: "notFound" }
    | { username: string, status: "error" }

export default function ProfilePage() {

    const { t } = useTranslation()

    const { username } = useParams()
    const { myUsername } = useOutletContext<MainLayoutContext>()

    const [result, setResult] = useState<ProfileResult|null>(null)
    const lastRequest = useRef(0)

    const profileId =
        result?.status === "ready" && result.username === username
            ? result.profile.id
            : null

    const friendshipUserId =
        profileId &&
        myUsername !== null &&
        result?.status === "ready" &&
        myUsername !== result.profile.username
            ? profileId
            : null

    const {
        state: followState,
        pending: followPending,
        syncing: followSyncing,
        mutationError: followError,
        toggleFollow,
        retry: retryFollow
    } = useFollow(profileId, myUsername)

    const {
        state: friendshipState,
        pending: friendshipPending,
        retry: retryFriendship,
        send: sendRequest,
        accept: acceptRequest,
        decline: declineRequest,
        remove: removeFriendship
    } = useFriendship(friendshipUserId, myUsername)

    function loadProfile(profileUsername: string) {
        lastRequest.current += 1
        const requestId = lastRequest.current

        getUserByUsername(profileUsername)
            .then((user) => {
                if (requestId !== lastRequest.current) return
                setResult({username: profileUsername, status: "ready", profile: user})
            })
            .catch((err: unknown) => {
                if (requestId !== lastRequest.current) return
                  if (err instanceof ApiError && (err.status === 404 || err.status === 400))
                      setResult({ username: profileUsername, status: "notFound" })
                  else
                      setResult({ username: profileUsername, status: "error" })
            })
    }

    useEffect(() => {
        if (!username) return
        loadProfile(username)

        return () => {
            lastRequest.current += 1
        }
    }, [username])

    function handleRetry() {
        if (!username) return
        setResult(null)
        loadProfile(username)
    }

    if (!result || result.username !== username)
        return <ProfileSkeleton />

    if (result.status === "notFound")
        return (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
                <h2 className="text-xl font-semibold">{ t("profile.notFoundTitle") }</h2>
                <p className="text-soft-text">{ t("profile.notFoundText") }</p>
                <Link to="/" className="text-primary hover:underline">{ t("profile.backHome") }</Link>
            </div>
        )

    if (result.status === "error")
        return (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
                <p className="text-sm text-red-500">{ t("profile.loadError") }</p>
                <button onClick={handleRetry}
                        className="rounded bg-soft-text/20 px-4 py-2 hover:bg-soft-text/30 cursor-pointer">
                    { t("retry") }
                </button>
            </div>
        )

    const relation: ProfileRelation = myUsername === null ? "guest"
                                        : myUsername === result.profile.username ? "own"
                                        : "other"
    return (
        <>
            <div className="flex flex-col gap-10">
                <ProfileHeader
                    profile={result.profile}
                    relation={relation}
                    followState={followState}
                    followPending={followPending}
                    followSyncing={followSyncing}
                    followError={followError}
                    onToggleFollow={toggleFollow}
                    onRetryFollow={retryFollow}
                    friendControls={
                        relation === "other" && (
                            <>
                                {friendshipState.status === "loading" && (
                                    <span role="status" className="text-sm text-soft-text">
                                        {t("friends.controls.loading")}
                                    </span>
                                )}

                                {friendshipState.status === "error" && (
                                    <div className="flex flex-col gap-2">
                                        <p role="alert" className="text-sm text-danger">
                                            {t("friends.controls.loadError")}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={retryFriendship}
                                            className="rounded-md bg-soft-text/20 px-4 py-2
                                                    text-sm hover:bg-soft-text/30 cursor-pointer">
                                            {t("retry")}
                                        </button>
                                    </div>
                                )}

                                {friendshipState.status === "ready" && (
                                    <FriendRequestControls
                                        key={result.profile.id}
                                        relation={relation}
                                        userId={result.profile.id}
                                        friendInfo={friendshipState.info}
                                        disabled={friendshipPending}
                                        username={result.profile.username}
                                        onRefresh={retryFriendship}
                                        onSend={sendRequest}
                                        onAccept={acceptRequest}
                                        onDecline={declineRequest}
                                        onRemove={removeFriendship}
                                    />
                                )}
                            </>
                        )
                    }
                />
                {relation !== "guest" && (
                    <ProfilePosts key={result.profile.id} userId={result.profile.id} />
                )}
            </div>
        </>
    )
}
