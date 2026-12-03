import { useTranslation } from "react-i18next";
import type { UserProfile } from "../../services/auth";
import { getUserByUsername, type FollowListType } from "../../services/users";
import { Link, NavLink, useParams } from "react-router";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../services/api";
import FollowList from "./components/FollowList";

type ProfileResult =
    | { username: string, status: "ready", profile: UserProfile }
    | { username: string, status: "notFound" }
    | { username: string, status: "error" }

type FollowListPageProps = {
    type: FollowListType
}

function tabClass({ isActive }: { isActive: boolean }) {
    return `flex-1 border-b-2 py-3 text-center text-sm font-medium transition-colors ${
        isActive ? "border-cyan-400 text-text" : "border-transparent text-soft-text hover:text-text"
    }`
}

export default function FollowListPage({ type }: FollowListPageProps) {
    
    const { t } = useTranslation()
    const { username } = useParams()

    const [result, setResult] = useState<ProfileResult|null>(null)
    const lastRequest = useRef(0)
    
    function loadProfile(profileUsername: string) {
        lastRequest.current += 1
        const requestId = lastRequest.current

        getUserByUsername(profileUsername)
            .then((user) => {
                if (requestId !== lastRequest.current) return
                setResult({ username: profileUsername, status: "ready", profile: user })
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
        return <div className="mx-auto h-40 w-full max-w-lg animate-pulse rounded-lg bg-soft-text/20"/>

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
                <p className="text-sm text-danger">{ t("profile.loadError") }</p>
                <button type="button" onClick={handleRetry}
                    className="rounded-md bg-soft-text/20 px-4 py-2 text-sm font-medium
                                hover:bg-soft-text/30 transition-colors cursor-pointer">
                    { t("retry") }
                </button>
            </div>
        )

    const { profile } = result

    return (
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
            <Link to={`/users/${profile.username}`}
                    className="self-start break-all font-semibold hover:underline">
                ← { profile.username }
            </Link>

            <nav aria-label={t("follows.tabs")} className="flex border-b border-soft-text/20">
                <NavLink to={`/users/${profile.username}/followers`} className={tabClass}>
                    { t("follows.followers") }
                </NavLink>
                <NavLink to={`/users/${profile.username}/following`} className={tabClass}>
                    { t("follows.following") }
                </NavLink>
            </nav>

            <FollowList key={`${profile.id}-${type}`} userId={profile.id} type={type} />
        </div>
    )

}