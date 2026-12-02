import { NavLink, useLocation } from "react-router"
import { useTranslation } from "react-i18next"
import { House, MessageCircle, ImagePlus, User, LogIn } from "lucide-react"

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
                       flex-col items-center justify-center \
                       gap-1 px-1 py-2 text-xs \
                       text-soft-text hover:text-text \
                       transition-colors"

    return (
        <nav
            aria-label={t("nav.mobileNavigation")}
            className="fixed bottom-0 inset-x-0 z-40
                       md:hidden bg-surface
                       border-t border-soft-text/30"
        >
            <div className="flex items-stretch">

                <NavLink
                    to="/feed"
                    className={({ isActive }) =>
                        `${itemClass} ${isActive ? "!text-primary" : ""}`
                    }
                >
                    <House
                        className="size-6"
                        aria-hidden="true"
                    />
                    <span>{t("nav.feed")}</span>
                </NavLink>

                <NavLink
                    to="#"
                    className={itemClass}
                >
                    <MessageCircle
                        className="size-6"
                        aria-hidden="true"
                    />
                    <span>{t("nav.messages")}</span>
                </NavLink>

                {isAuth && (
                    <NavLink
                        to="/posts/new"
                        state={{
                            from: location.pathname + location.search
                        }}
                        className={`${itemClass} !text-primary`}
                    >
                        <ImagePlus
                            className="size-6"
                            aria-hidden="true"
                        />
                        <span>{t("nav.newPost")}</span>
                    </NavLink>
                )}

                {isAuth && myUsername && (
                    <NavLink
                        to={`/users/${myUsername}`}
                        className={({ isActive }) =>
                            `${itemClass} ${isActive ? "!text-primary" : ""}`
                        }
                    >
                        <User
                            className="size-6"
                            aria-hidden="true"
                        />
                        <span>{t("nav.profile")}</span>
                    </NavLink>
                )}

                {!isAuth && (
                    <NavLink
                        to="/login"
                        className={itemClass}
                    >
                        <LogIn
                            className="size-6"
                            aria-hidden="true"
                        />
                        <span>{t("auth.loginButton")}</span>
                    </NavLink>
                )}

            </div>
        </nav>
    )
}