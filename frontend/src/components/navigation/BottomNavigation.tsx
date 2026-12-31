import { Link, NavLink, useLocation } from "react-router"
import { useTranslation } from "react-i18next"
import { House, MessageCircle, ImagePlus, User, LogIn, Search } from "lucide-react"

type BottomNavigationProps = {
    isAuth: boolean;
    myUsername: string | null
};

export default function BottomNavigation({
    isAuth,
    myUsername
}: BottomNavigationProps) {

    const { t } = useTranslation()
    const location = useLocation()

    const itemClass = "flex flex-1 min-w-0 min-h-14 \
                       flex-col items-center justify-start \
                       gap-1 px-1 py-2 text-xs text-center \
                       text-soft-text hover:text-text \
                       border-t-2 border-transparent \
                       transition-colors"

    return (
        <nav
            aria-label={t("nav.mobileNavigation")}
            className="sticky bottom-0 z-40 shrink-0
                       md:hidden bg-surface
                       border-t border-soft-text/30
                       pb-[env(safe-area-inset-bottom,0px)]
                       pl-[env(safe-area-inset-left,0px)]
                       pr-[env(safe-area-inset-right,0px)]"
        >
            <div className="flex items-stretch">

                <NavLink
                    to="/feed"
                    className={({ isActive }) =>
                        `${itemClass} ${isActive ? "text-primary! border-primary!" : ""}`
                    }
                >
                    <House
                        className="size-6 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="w-full wrap-anywhere">{t("nav.feed")}</span>
                </NavLink>

                <NavLink
                    to="/search"
                    className={({ isActive }) =>
                        `${itemClass} ${isActive ? "text-primary! border-primary!" : ""}`
                    }
                >
                    <Search
                        className="size-6 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="w-full wrap-anywhere">{t("nav.search")}</span>
                </NavLink>

                <Link
                    to="#"
                    className={itemClass}
                >
                    <MessageCircle
                        className="size-6 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="w-full wrap-anywhere">{t("nav.messages")}</span>
                </Link>

                {isAuth && (
                    <NavLink
                        to="/posts/new"
                        state={{
                            from: location.pathname + location.search
                        }}
                        className={({isActive}) => `${itemClass} ${isActive ? "text-primary! border-primary!" : ""}`}
                    >
                        <span className="flex items-center justify-center rounded-full 
                                            bg-cyan-400 px-3 py-0.5 text-transcendence">
                            <ImagePlus
                                className="size-5 shrink-0"
                                aria-hidden="true"
                            />
                        </span>
                        <span className="w-full wrap-anywhere">{t("nav.publish")}</span>
                    </NavLink>
                )}

                {isAuth && myUsername && (
                    <NavLink
                        to={`/users/${myUsername}`}
                        className={({ isActive }) =>
                            `${itemClass} ${isActive ? "text-primary! border-primary!" : ""}`
                        }
                    >
                        <User
                            className="size-6 shrink-0"
                            aria-hidden="true"
                        />
                        <span className="w-full wrap-anywhere">{t("nav.profile")}</span>
                    </NavLink>
                )}

                {!isAuth && (
                    <NavLink
                        to="/login"
                        className={itemClass}
                    >
                        <LogIn
                            className="size-6 shrink-0"
                            aria-hidden="true"
                        />
                        <span className="w-full wrap-anywhere">{t("auth.loginButton")}</span>
                    </NavLink>
                )}

            </div>
        </nav>
    )
}