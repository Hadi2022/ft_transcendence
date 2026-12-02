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
        <header className="flex flex-row justify-between p-5
                border-t border-soft-text/20
                bg-surface items-center
                sticky top-0 z-50">

            <h1>Transcendence</h1>

            <nav className="flex flex-row gap-4 items-center">

                <NavLink to="/feed" className="navlink">
                    {t("nav.feed")}
                </NavLink>

                <NavLink to="#" className="navlink">
                    {t("nav.messages")}
                </NavLink>

                {myUsername && (
                    <NavLink
                        to={`/users/${myUsername}`}
                        className="navlink">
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
                                   hover:bg-cyan-300 transition-colors">
                        {t("nav.newPost")}
                    </Link>
                )}

                {isAuth && (
                    <button
                        className="navlink disabled:opacity-50
                                   hover:cursor-pointer border
                                   border-soft-text/30 px-3 py-2 rounded-md"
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