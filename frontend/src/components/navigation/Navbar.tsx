import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"
import { House, MessageCircle, User, ImagePlus, LogIn, LogOut, Search, ChartColumn } from "lucide-react"
import NavItem from "./NavItem"
import LanguageSelector from "../LanguageSelector"
import Tooltip from "../Tooltip"
import MobileMenu from "./MobileMenu"

type NavbarProps = {
    isAuth: boolean
    myUsername: string | null
    isLoggingOut: boolean
    logoutError: string | null
    onLogout: () => void
};

export default function Navbar({
    isAuth,
    myUsername,
    isLoggingOut,
    logoutError,
    onLogout
}: NavbarProps) {

    const { t } = useTranslation()
    const location = useLocation()

    return (
            <header className="flex flex-col
                    gap-4
                    pt-[calc(0.75rem+env(safe-area-inset-top,0px))]
                    pb-3
                    pl-[calc(1rem+env(safe-area-inset-left,0px))]
                    pr-[calc(1rem+env(safe-area-inset-right,0px))]
                    md:px-4 md:py-3 lg:p-5
                    border-t border-soft-text/20
                    bg-surface
                    sticky top-0 z-50">

            <div className="flex flex-row justify-between
                items-center gap-4 w-full">

                <h1 className="min-w-0 truncate md:shrink-0">
                    Transcendence
                </h1>

                <nav
                    aria-label={t("nav.mainNavigation")} 
                    className="hidden md:flex flex-row
                                gap-2 lg:gap-4 items-center">

                    <NavItem
                        to="/feed"
                        label={t("nav.feed")}
                        icon={House}
                    />

                    <NavItem
                        to="/search"
                        label={t("nav.search")}
                        icon={Search}
                    />

                    { isAuth && (
                        <NavItem
                            to="/analytics"
                            label={t("nav.analytics")}
                            icon={ChartColumn}
                        />
                    )}


                    <NavItem
                        to="#"
                        label={t("nav.messages")}
                        icon={MessageCircle}
                        isPlaceholder
                    />

                    {myUsername && (
                        <NavItem
                            to={`/users/${myUsername}`}
                            label={t("nav.profile")}
                            icon={User}
                        />
                    )}

                    {isAuth && (
                        <Tooltip label={t("nav.newPost")} tabletOnly>
                            <Link
                                to="/posts/new"
                                state={{
                                    from: location.pathname + location.search
                                }}
                                aria-label={t("nav.newPost")}
                                className="rounded-md bg-cyan-400
                                        px-2 lg:px-4 py-2
                                        text-sm font-medium text-transcendence
                                        hover:bg-cyan-300 transition-colors
                                        whitespace-nowrap
                                        inline-flex items-center justify-center
                                        min-h-11 min-w-11"
                            >
                                <ImagePlus
                                    className="size-6 lg:hidden"
                                    aria-hidden="true"
                                />

                                <span className="hidden lg:inline">
                                    {t("nav.newPost")}
                                </span>
                            </Link>
                        </Tooltip>
                    )}

                    {!isAuth && (
                        <Tooltip label={t("auth.loginButton")} tabletOnly>
                            <Link
                                to="/login"
                                aria-label={t("auth.loginButton")}
                                className="navlink hover:cursor-pointer
                                        lg:border lg:border-soft-text/30
                                        px-2 lg:px-3 py-2 rounded-md
                                        whitespace-nowrap
                                        inline-flex items-center justify-center
                                        min-h-11 min-w-11"
                            >
                                <LogIn
                                    className="size-6 lg:hidden"
                                    aria-hidden="true"
                                />

                                <span className="hidden lg:inline">
                                    {t("auth.loginButton")}
                                </span>
                            </Link>
                        </Tooltip>
                    )}

                    {isAuth && (
                        <Tooltip
                            label={isLoggingOut
                                ? t("nav.loggingOut")
                                : t("nav.logout")}
                            tabletOnly
                        >
                            <button
                                className="navlink disabled:opacity-50
                                        hover:cursor-pointer
                                        lg:border lg:border-soft-text/30
                                        px-2 lg:px-3 py-2 rounded-md
                                        whitespace-nowrap
                                        inline-flex items-center justify-center
                                        min-h-11 min-w-11"
                                onClick={onLogout}
                                disabled={isLoggingOut}
                                aria-label={isLoggingOut
                                    ? t("nav.loggingOut")
                                    : t("nav.logout")}
                                aria-busy={isLoggingOut}
                            >
                                <LogOut
                                    className="size-6 lg:hidden"
                                    aria-hidden="true"
                                />

                                <span className="hidden lg:inline">
                                    {isLoggingOut
                                        ? t("nav.loggingOut")
                                        : t("nav.logout")}
                                </span>
                            </button>
                        </Tooltip>
                    )}

                    <div className="hidden lg:block">
                        <LanguageSelector />
                    </div>

                    <div className="lg:hidden">
                        <LanguageSelector compact />
                    </div>

                </nav>
                <MobileMenu
                    key={location.key}
                    isAuth={isAuth}
                    isLoggingOut={isLoggingOut}
                    onLogout={onLogout}
                />
            </div>

            {logoutError && (
                <p
                    role="alert"
                    className="text-sm text-danger"
                >
                    {t(logoutError)}
                </p>
            )}

        </header>
    );
}
