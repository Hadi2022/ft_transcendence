import { useTranslation } from "react-i18next"
import { ANALYTICS_PERIODS, type AnalyticsPeriod } from "../../services/analytics"

type PeriodSelectorProps = {
    value: AnalyticsPeriod
    onChange: (period: AnalyticsPeriod) => void
}

export default function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
    
    const { t } = useTranslation()

    return (
        <div role="group" aria-label={ t("analytics.period.label") }
                className="inline-flex rounded-lg bg-surface p-1">
            { ANALYTICS_PERIODS.map((period) => (
                <button key={period} type="button"
                        aria-pressed={period === value}
                        onClick={() => onChange(period)}
                        className={`min-h-11 cursor-pointer rounded-md px-4 text-sm
                                    font-medium transition-colors
                                    ${period === value
                                        ? "bg-cyan-400 text-transcendence"
                                        : "text-soft-text hover:text-text"}`}>
                    { t("analytics.period.days", { count: period }) }
                </button>
            ))}
        </div>
    )
}