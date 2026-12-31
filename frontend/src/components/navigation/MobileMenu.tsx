import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Menu, X, LogOut, ChartColumn } from "lucide-react"
import LanguageSelector from "../LanguageSelector"
import { NavLink } from "react-router"

type MobileMenuProps = {
    isAuth: boolean
    isLoggingOut: boolean
    onLogout: () => void
}

export default function MobileMenu({
    isAuth,
    isLoggingOut,
    onLogout
}: MobileMenuProps) {

    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)

    const menuRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        const mediaQuery = window.matchMedia("(min-width: 768px)")

        function handleBreakpointChange(event: MediaQueryListEvent) {
            if (event.matches) {
                setIsOpen(false)
            }
        }

        mediaQuery.addEventListener("change", handleBreakpointChange)

        return () => {
            mediaQuery.removeEventListener(
                "change",
                handleBreakpointChange
            )
        }
    }, [])

    useEffect(() => {
        if (!isOpen)
            return

        function handlePointerDown(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !menuRef.current?.contains(event.target)
            ) {
                setIsOpen(false)
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false)
                buttonRef.current?.focus()
            }
        }

        document.addEventListener("pointerdown", handlePointerDown)
        document.addEventListener("keydown", handleKeyDown)

        return () => {
            document.removeEventListener(
                "pointerdown",
                handlePointerDown
            )

            document.removeEventListener(
                "keydown",
                handleKeyDown
            )
        }

    }, [isOpen])

    return (
        <div
            ref={menuRef}
            className="relative shrink-0 md:hidden"
        >
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setIsOpen(previous => !previous)}
                aria-label={isOpen
                    ? t("nav.closeMenu")
                    : t("nav.openMenu")}
                aria-expanded={isOpen}
                aria-controls="mobile-menu"
                className="inline-flex items-center justify-center
                           min-h-11 min-w-11 rounded-md
                           hover:bg-soft-text/10
                           transition-colors cursor-pointer"
            >
                {isOpen ? (
                    <X className="size-6" aria-hidden="true" />
                ) : (
                    <Menu className="size-6" aria-hidden="true" />
                )}
            </button>

            {isOpen && (
                <div
                    id="mobile-menu"
                    className="absolute right-0 top-full mt-2
                               w-56 rounded-md
                               max-w-[calc(100vw-2rem-env(safe-area-inset-left,0px)-env(safe-area-inset-right,0px))]
                               bg-surface
                               border border-soft-text/30
                               shadow-lg p-3
                               flex flex-col gap-3"
                >
                    <LanguageSelector />

                    {isAuth && (
                        <>
                            <NavLink to="/analytics"
                                    className={ ({ isActive}) => `flex items-center gap-3
                                                min-h-11 px-2  py-2
                                                rounded-md border-l-2
                                                hover:bg-soft-text/10
                                                transition-colors
                                                ${isActive
                                                    ? "border-primary text-primary"
                                                    : "border-transparent"
                                                }
                                                `}>
                                <ChartColumn
                                    className="size-5 shrink-0"
                                    aria-hidden="true" />
                                    <span className="min-w-0 wrap-anywhere">
                                        { t("nav.analytics") }
                                    </span>
                            </NavLink>
                            <hr className="border-soft-text/20" />

                            <button
                                type="button"
                                onClick={onLogout}
                                disabled={isLoggingOut}
                                aria-busy={isLoggingOut}
                                className="flex items-center gap-3
                                           min-h-11 px-2 py-2
                                           rounded-md text-danger
                                           hover:bg-danger/10
                                           disabled:opacity-50
                                           cursor-pointer
                                           transition-colors"
                            >
                                <LogOut
                                    className="size-5 shrink-0"
                                    aria-hidden="true"
                                />

                                <span className="min-w-0 wrap-anywhere">
                                    {isLoggingOut
                                        ? t("nav.loggingOut")
                                        : t("nav.logout")}
                                </span>
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    )
}