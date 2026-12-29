import { useTranslation } from "react-i18next"

type MetricCardProps = {
    label: string
    value: number | string
}

export default function MetricCard({ label, value}: MetricCardProps) {

    const { i18n } = useTranslation()

    return (
        <div className="flex min-w-0 flex-col gap-1 rounded-xl bg-surface p-4">
            <dt className="text-sm text-soft-text">{ label }</dt>
            <dd className="text-2xl font-semibold wrap-anywhere">
                { typeof value === "number" ? value.toLocaleString(i18n.language) : value}
            </dd>
        </div>
    )
}