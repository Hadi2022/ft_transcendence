import { useTranslation } from "react-i18next"
import type { ActivityMetrics, DailyActivity } from "../../services/analytics"
import { useId } from "react"
import { formatUtcDay } from "../../utils/dateRange"

export type ChartSeries = {
    key: keyof ActivityMetrics
    label: string
    colorClass: string
}

type ActivityChartProps = {
    title: string
    activity: DailyActivity[]
    series: ChartSeries[]
}

export default function ActivityChart({ title, activity, series }: ActivityChartProps) {

    const { t, i18n } = useTranslation()
    const titleId= useId()

    const totals = activity.map((day) => 
        series.reduce((sum, item) => sum + day[item.key], 0)
    )

    const maxTotal = Math.max(1, ...totals)

    function formatDate(date: string) {
        return formatUtcDay(date, i18n.language, { day: "numeric", month: "short"})
    }

    return (
        <figure aria-labelledby={titleId}
                className="flex min-w-0 flex-col gap-3 rounded-xl bg-surface p-4">
            <figcaption id={titleId} className="font-semibold">
                { title }
            </figcaption>

            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-soft-text">
                { series.map((item) => (
                    <li key={item.key} className="flex items-center gap-2">
                        <span aria-hidden="true" className={`size-3 rounded-sm ${item.colorClass}`} />
                        { item.label }
                    </li>
                ))}
            </ul>

            <div aria-hidden="true" className="flex h-40 items-end gap-px">
                { activity.map((day, index) => (
                    <div key={day.date}
                            title={`${formatDate(day.date)}: ${totals[index]}`}
                            className="flex h-full min-w-0 flex-1 flex-col-reverse">
                        { series.map((item) => (
                            <div key={item.key} className={item.colorClass}
                                    style={{ height: `${(day[item.key] / maxTotal) * 100}%` }} />
                        ))}
                    </div>
                ))}
            </div>

            { activity.length > 0 && (
                <div aria-hidden="true" className="flex justify-between text-xs text-soft-text">
                    <span>{ formatDate(activity[0].date) }</span>
                    <span>{ formatDate(activity[activity.length-1].date) }</span>
                </div>
            )}

            <details className="text-sm">
                <summary className="cursor-pointer text-soft-text">
                    { t("analytics.chart.showTable") }
                </summary>
                <div className="mt-2 max-h-64 overflow-auto">
                    <table className="w-full text-left">
                        <caption className="sr-only">{ title }</caption>
                        <thead>
                            <tr>
                                <th scope="col" className="py-1 pr-4">{ t("analytics.chart.date") }</th>
                                { series.map((item) => (
                                    <th key={item.key} scope="col" className="py-1 pr-4">{ item.label }</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            { activity.map((day) => (
                                <tr key={day.date} className="border-t border-soft-text/20">
                                    <th scope="row" className="py-1 pr-4 font-normal">{ formatDate(day.date) }</th>
                                    { series.map((item => (
                                        <td key={item.key} className="py-1 pr-4">{ day[item.key] }</td>
                                    )))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

            </details>

        </figure>
    )
}