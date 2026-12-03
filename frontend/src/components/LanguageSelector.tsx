import { useTranslation } from "react-i18next"

type LanguageSelectorProps = {
    compact?: boolean;
}

export default function LanguageSelector({
    compact = false
}: LanguageSelectorProps) {

    const { t, i18n } = useTranslation()

    return (
        <select 
            className={`bg-surface text-text text-sm border
                        border-soft-text/30 rounded-md px-3 py-2
                        focus:outline-none focus:border-primary 
                        cursor-pointer
                        ${compact ? "px-2 min-h-11" : "px-3"}`}

            value={i18n.resolvedLanguage}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
            aria-label={t("nav.language")}
        >
            <option value="es">
                {compact ? "ES 🇪🇸" : "Español 🇪🇸"}
            </option>

            <option value="en">
                {compact ? "EN 🇬🇧" : "English 🇬🇧"}
            </option>

            <option value="nl">
                {compact ? "NL 🇳🇱" : "Nederlands 🇳🇱"}
            </option>
        </select>
    )
}
