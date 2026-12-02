import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router";
import LanguageSelector from "../LanguageSelector";

type NavbarProps = {
    isAuth: boolean;
    myUsername: string | null;
    isLoggingOut: boolean;
    logoutError: string | null;
    onLogout: () => void;
};

export default function Navbar({
    isAuth,
    myUsername,
    isLoggingOut,
    logoutError,
    onLogout
}: NavbarProps) {

    const { t } = useTranslation();
    const location = useLocation();

    return (
        <header className="flex flex-row justify-between
                gap-4 px-4 py-3 lg:p5
                border-t border-soft-text/20
                bg-surface items-center
                sticky top-0 z-50">

            <h1 className="shrink-0 whitespace-nowrap">
                Transcendence
            </h1>

            <nav className="hidden md:flex flex-row
                            gap-2 lg:gap-4 items-center">

                <NavLink to="/feed" className="navlink whitespace-nowrap">
                    {t("nav.feed")}
                </NavLink>

                <NavLink to="#" className="navlink whitespace-nowrap">
                    {t("nav.messages")}
                </NavLink>

                {myUsername && (
                    <NavLink
                        to={`/users/${myUsername}`}
                        className="navlink whitespace-nowrap">
                        {t("nav.profile")}
                    </NavLink>
                )}

                {isAuth && (
                    <Link
                        to="/posts/new"
                        state={{
                            from: location.pathname + location.search
                        }}
                        className="rounded-md bg-cyan-400 px-4 py-2
                                   text-sm font-medium text-white
                                   hover:bg-cyan-300 transition-colors
                                   whitespace-nowrap">
                        {t("nav.newPost")}
                    </Link>
                )}

                {!isAuth && (
                    <Link
                        to="/login"
                        className="navlink hover:cursor-pointer
                                   border border-soft-text/30
                                   px-3 py-2 rounded-md
                                   whitespace-nowrap">
                        {t("auth.loginButton")}
                    </Link>
                )}

                {isAuth && (
                    <button
                        className="navlink disabled:opacity-50
                                   hover:cursor-pointer border
                                   border-soft-text/30 px-3 py-2 rounded-md
                                   whitespace-nowrap"
                        onClick={onLogout}
                        disabled={isLoggingOut}>

                        {isLoggingOut
                            ? t("nav.loggingOut")
                            : t("nav.logout")}
                    </button>
                )}

                {logoutError && (
                    <p className="text-sm text-red-500">
                        {t(logoutError)}
                    </p>
                )}

                <LanguageSelector />

            </nav>
        </header>
    );
}