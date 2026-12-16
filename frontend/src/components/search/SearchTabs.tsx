import { useTranslation } from "react-i18next";
import type { SearchTab } from "../../hooks/useSearchCriteria";
import { useRef, type KeyboardEvent } from "react";

const TABS: SearchTab[] = ["users", "posts"]

type SearchTabsProps = {
    tab: SearchTab
    tabIds: Record<SearchTab, string>
    panelId: string
    onChange: (tab: SearchTab) => void
}

export default function SearchTabs({ tab, tabIds, panelId, onChange }: SearchTabsProps) {
    const { t } = useTranslation()
    const buttonsRef = useRef<Partial<Record<SearchTab, HTMLButtonElement|null>>>({})

    function handleKeyDown(e: KeyboardEvent<HTMLDivElement>)  {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
        e.preventDefault()

        const step = e.key === "ArrowRight" ? 1 : -1
        const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length]

        onChange(next)
        buttonsRef.current[next]?.focus()
    }

    return (
        <div role="tablist" aria-label={ t("search.tabsLabel") } onKeyDown={handleKeyDown}
                className="flex border-b border-soft-text/20">
            { TABS.map((value) => {
                const isActive = value === tab
                return (
                    <button key={value}
                            ref={(el) => { buttonsRef.current[value] = el }}
                            type="button"
                            role="tab"
                            id={tabIds[value]}
                            aria-selected={isActive}
                            aria-controls={panelId}
                            tabIndex={isActive ? 0 : -1}
                            onClick={() => { if (!isActive) onChange(value) }}
                            className={`flex-1 cursor-pointer border-b-2 py-3 text-center text-sm
                                        font-medium transition-colors focus-visible:outline-2
                                        focus-visible:outline-offset-2 focus-visible:outline-blue-400
                                        ${isActive ? "border-cyan-400 text-text"
                                            : "border-transparent text-soft-text hover:text-text"}`}>
                        { t(`search.tab.${value}`) }
                    </button>
                )
            })

            }

        </div>
    )
}