import { Outlet, useNavigate } from "react-router";
import Navbar from "../components/navigation/Navbar";
import { getCurrentUser, logout } from "../services/auth";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "../services/api";
import BottomNavigation from "../components/navigation/BottomNavigation";
import PresenceProvider from "../contexts/PresenceProvider";
import PostLikesProvider from "../contexts/PostLikesProvider";
import PostCommentCountsProvider from "../contexts/PostCommentCountsProvider";

export type MainLayoutContext = {
    myUsername: string | null
    myUserId: string | null
}

export default function MainLayout() {
    
    const navigate = useNavigate()

    const [isAuth, setIsAuth] = useState(false)
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const [logoutError, setLogoutError] = useState<string|null>(null)
    const [myUsername, setMyUsername] = useState<string|null>(null)
    const [myUserId, setMyUserId] = useState<string|null>(null)

    const lastRequest = useRef(0)

    function checkSession() {
        lastRequest.current += 1
        const requestId = lastRequest.current

        getCurrentUser()
            .then((user) => {
                if (requestId !== lastRequest.current) return
                setIsAuth(user ? true : false)
                setMyUsername(user?.username ?? null)
                setMyUserId(user?.id ?? null)
            })
            .catch(() => null)
    }

    useEffect(() => {
        checkSession()

        window.addEventListener("focus", checkSession)
        return () => window.removeEventListener("focus", checkSession)
    }, [])

    async function handleLogout() {
        if (isLoggingOut) return
        
        lastRequest.current += 1
        setIsLoggingOut(true)
        setLogoutError(null)
        try {
            await logout()
            setIsAuth(false)
            setMyUsername(null)
            setMyUserId(null)
            navigate("/login", {replace: true})
        } catch (err: unknown) {
            if (err instanceof ApiError && err.status === 401) {
                setIsAuth(false)
                setMyUsername(null)
                setMyUserId(null)
                navigate("/login", {replace: true})
            } else {
                setLogoutError("nav.logoutError")
            }
        } finally {
            lastRequest.current += 1
            setIsLoggingOut(false)
        }
    }

    return (
        <PresenceProvider userId={isAuth ? myUserId : null}>
            <PostLikesProvider>
                <PostCommentCountsProvider>
                    <div className="flex flex-col bg-transcendence
                        text-text min-h-dvh">

                        <Navbar
                            isAuth={isAuth}
                            myUsername={myUsername}
                            isLoggingOut={isLoggingOut}
                            logoutError={logoutError}
                            onLogout={handleLogout}
                        />

                        <main className="mx-auto w-full
                                        max-w-5xl flex-1 py-6
                                        pl-[calc(1rem+env(safe-area-inset-left,0px))]
                                        pr-[calc(1rem+env(safe-area-inset-right,0px))]
                                        md:px-4">

                            <Outlet context={{myUsername, myUserId}}/>

                        </main>

                        <footer className="bg-surface py-10
                                        pl-[calc(1.25rem+env(safe-area-inset-left,0px))]
                                        pr-[calc(1.25rem+env(safe-area-inset-right,0px))]
                                        md:px-5">
                            <p>@ {new Date().getFullYear()} Transcendence</p>
                        </footer>

                        <BottomNavigation
                            isAuth={isAuth}
                            myUsername={myUsername}
                        />

                    </div>
                </PostCommentCountsProvider>
            </PostLikesProvider>
        </PresenceProvider>
    )
}
