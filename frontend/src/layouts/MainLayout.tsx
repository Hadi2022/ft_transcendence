import { Outlet, useNavigate } from "react-router";
import Navbar from "../components/navigation/Navbar";
import { getCurrentUser, logout } from "../services/auth";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "../services/api";
import BottomNavigation from "../components/navigation/BottomNavigation";

export type MainLayoutContext = {
    myUsername: string | null
}

export default function MainLayout() {
    
    const navigate = useNavigate()

    const [isAuth, setIsAuth] = useState(false)
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const [logoutError, setLogoutError] = useState<string|null>(null)
    const [myUsername, setMyUsername] = useState<string|null>(null)

    const lastRequest = useRef(0)

    function checkSession() {
        lastRequest.current += 1
        const requestId = lastRequest.current

        getCurrentUser()
            .then((user) => {
                if (requestId !== lastRequest.current) return
                setIsAuth(true)
                setMyUsername(user.username)
            })
            .catch((err: unknown) => {
                if (requestId !== lastRequest.current) return
                if (err instanceof ApiError && err.status === 401) {
                    setIsAuth(false)
                    setMyUsername(null)
                }
            })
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
            navigate("/login", {replace: true})
        } catch (err: unknown) {
            if (err instanceof ApiError && err.status === 401) {
                setIsAuth(false)
                setMyUsername(null)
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
        <div className="flex flex-col bg-transcendence
                        text-text min-h-screen
                        pb-20 md:pb-0">

            <Navbar
                isAuth={isAuth}
                myUsername={myUsername}
                isLoggingOut={isLoggingOut}
                logoutError={logoutError}
                onLogout={handleLogout}
            />

            <main className="mx-auto w-full
                            max-w-5xl flex-1
                            px-4 py-6">

                <Outlet context={{myUsername}}/>

            </main>

            <BottomNavigation
                isAuth={isAuth}
                myUsername={myUsername}
            />

            <footer className="bg-surface py-10 px-5">
                <p>@ {new Date().getFullYear()} Transcendence</p>
            </footer>

        </div>
    )
}
