import { useId, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, useOutletContext } from "react-router"
import type { MainLayoutContext } from "../../layouts/MainLayout"
import { useAnalytics } from "../../hooks/useAnalytics"
import { DEFAULT_ANALYTICS_PERIOD, type AnalyticsPeriod, type UserAnalytics } from "../../services/analytics"
import { formatUtcDay } from "../../utils/dateRange"
import PeriodSelector from "../../components/analytics/PeriodSelector"
import MetricCard from "../../components/analytics/MetricCard"
import ActivityChart, { type ChartSeries } from "../../components/analytics/ActivityChart"

export default function AnalyticsPage() {

    const { t } = useTranslation()
    const { myUserId } = useOutletContext<MainLayoutContext>()
    const headingId = useId()

    const [period, setPeriod] = useState<AnalyticsPeriod>(DEFAULT_ANALYTICS_PERIOD)
    const { result, retry } = useAnalytics(period, myUserId)

    function renderContent() {
        if (!result)
            return (
                <div role="status" className="flex flex-col gap-4">
                    <span className="sr-only">{ t("analytics.loading") }</span>
                    <div aria-hidden="true"
                            className="h-28 animate-pulse rounded-xl bg-surface motion-reduce:animate-none" />
                    <div aria-hidden="true"
                            className="h-64 animate-pulse rounded-xl bg-surface motion-reduce:animate-none" />
                </div>
            )

        if (result.status === "unauthorized")
            return (
                <div className="flex flex-col items-center gap-4 py-16 text-center">
                    <p role="alert" className="text-sm text-danger">{ t("analytics.unauthorized") }</p>
                    <Link to="/login" className="text-primary hover:underline">
                        { t("auth.loginButton") }
                    </Link>
                </div>
            )

        if (result.status === "error")
            return (
                <div className="flex flex-col items-center gap-4 py-16 text-center">
                    <p role="alert" className="text-sm text-danger">
                        { t("analytics.loadError") }
                    </p>
                    <button type="button" onClick={retry}
                            className="cursor-pointer rounded-md bg-soft-text/20 px-4 py-2 text-sm
                                        font-medium transition-colors hover:bg-soft-text/30">
                        { t("retry") }
                    </button>
                </div>
            )

        return <AnalyticsDashboard data={result.data} />
    }

    return (
        <section aria-labelledby={headingId} className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h2 id={headingId} className="text-2xl font-semibold">{ t("analytics.title") }</h2>
                    <p className="text-sm text-soft-text">{ t("analytics.subtitle") }</p>
                </div>
                <PeriodSelector value={period} onChange={setPeriod} />
            </header>
            { renderContent() }
        </section>
    )
}

function AnalyticsDashboard({ data }: { data: UserAnalytics }) {
    const { t, i18n } = useTranslation()
    const { metrics, insights, activity } = data
    
    const personalSeries: ChartSeries[] = [
        { key: "postsPublished", label: t("analytics.metrics.postsPublished"), colorClass: "bg-cyan-400" },
        { key: "likesGiven", label: t("analytics.metrics.likesGiven"), colorClass: "bg-violet-400" },
        { key: "commentsMade", label: t("analytics.metrics.commentsMade"), colorClass: "bg-amber-400" },
    ]

    const receivedSeries: ChartSeries[] = [
        { key: "likesReceived", label: t("analytics.metrics.likesReceived"), colorClass: "bg-rose-400" },
        { key: "commentsReceived", label: t("analytics.metrics.commentsReceived"), colorClass: "bg-emerald-400" }
    ]

    const hasPeriodActivity = [...personalSeries, ...receivedSeries]
            .some((item) => metrics[item.key] > 0)

    const periodNote = t("analytics.periodNote", { count: data.period })
    const firstDay = activity.at(0)?.date
    const lastDay = activity.at(-1)?.date

    function formatLongDay(day: string) {
        return formatUtcDay(day, i18n.language, { day: "numeric", month: "long", year: "numeric" })
    }

    function formatAverage(value: number | null) {
        return value === null
            ? t("analytics.notAvailable")
            : value.toLocaleString(i18n.language, { maximumFractionDigits: 2 })
    } 

    return (
        <div className="flex flex-col gap-8">
            { firstDay && lastDay && (
                <p className="text-sm text-soft-text">
                    { t("analytics.range", { from: formatLongDay(firstDay), to: formatLongDay(lastDay) }) }
                </p>
            )}

            { !hasPeriodActivity && (
                <p className="rounded-xl bg-surface p-4 text-sm text-soft-text">
                    { t("analytics.empty") }
                </p>
            )}

            <DashboardSection title={ t("analytics.sections.personal") } note={periodNote}>
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    { personalSeries.map((item) => (
                        <MetricCard key={ item.key } label={item.label} value={metrics[item.key]} />
                    ))}
                </dl>
                { hasPeriodActivity && (
                    <ActivityChart title={ t("analytics.chart.personal") }
                                    activity={activity} series={personalSeries} />
                )}
            </DashboardSection>

            <DashboardSection title={ t("analytics.sections.received") } note={periodNote}>
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    { receivedSeries.map((item) => (
                        <MetricCard key={ item.key } label={item.label} value={metrics[item.key]} />
                    ))}
                </dl>
                { hasPeriodActivity && (
                    <ActivityChart title={ t("analytics.chart.received") }
                                    activity={activity} series={receivedSeries} />
                )}
            </DashboardSection>

            <DashboardSection title={ t("analytics.sections.social") } note={ t("analytics.socialNote") }>
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <MetricCard label={ t("analytics.metrics.followers") } value={metrics.followers} />
                    <MetricCard label={ t("analytics.metrics.following") } value={metrics.following} />
                    <MetricCard label={ t("analytics.metrics.friends") } value={metrics.friends} />
                </dl>
            </DashboardSection>

            <DashboardSection title={ t("analytics.sections.insights") } note={periodNote}>
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <MetricCard label={ t("analytics.insights.averageLikes") }
                                value={formatAverage(insights.averageLikesPerPost)} />
                    <MetricCard label={ t("analytics.insights.averageComments") }
                                value={formatAverage(insights.averageCommentsPerPost)} />
                    <MetricCard label={ t("analytics.insights.mostActiveDay") }
                                value={insights.mostActiveDay
                                        ? t("analytics.insights.mostActiveDayValue", {
                                            date: formatLongDay(insights.mostActiveDay.date),
                                            count: insights.mostActiveDay.activityCount
                                        }) : t("analytics.notAvailable")} />
                </dl>
            </DashboardSection>
            

        </div>
    )
}

type DashboardSectionProps = {
    title: string
    note: string
    children: ReactNode
}

function DashboardSection({ title, note, children}: DashboardSectionProps) {
    
    const headingId = useId()

    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-3">
            <div>
                <h3 id={headingId} className="text-lg font-semibold">{ title }</h3>
                <p className="text-sm text-soft-text">{ note }</p>
            </div>
            { children }
        </section>
    )
}