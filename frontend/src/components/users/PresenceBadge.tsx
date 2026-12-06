import { useTranslation } from "react-i18next"
import type { PresenceStatus } from "../../contexts/PresenceContext"

interface PresenceBadgeProps {
    status: PresenceStatus
}

const presenceColors: Record<PresenceStatus, string> = {
    online: "bg-green-500",
    offline: "bg-gray-400",
    unknown: "bg-yellow-500",
}

export default function PresenceBadge({ status }: PresenceBadgeProps) {
    const { t } = useTranslation()
    const label = t(`friends.presence.${status}`)

    return (
        <span
            role="img"
            aria-label={label}
            title={label}
            className={`absolute bottom-0 right-0 size-3.5
                        rounded-full border-2 border-transcendence
                        ${presenceColors[status]}`}
        />
    )
}
