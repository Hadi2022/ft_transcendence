
function toLocalDate(date: string, extraDays = 0): Date {
    const [year, month, day] = date.split("-").map(Number)
    return new Date(year, month - 1, day + extraDays)
}

export function startOfDayIso(date: string): string {
    return toLocalDate(date).toISOString()
}

export function startOfNextDayIso(date: string): string {
    return toLocalDate(date, 1).toISOString()
}

export function isCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
        return false

    const [year, month, day] = value.split("-").map(Number)
    const date = toLocalDate(value)

    return date.getFullYear() === year
            && date.getMonth() === month - 1
            && date.getDate() === day
}

export function formatUtcDay(
    day: string,
    locale: string,
    options: Intl.DateTimeFormatOptions
) : string {
    return (new Date(`${day}T00:00:00Z`).toLocaleDateString(locale, {
        ...options,
        timeZone: "UTC"
    }))
}