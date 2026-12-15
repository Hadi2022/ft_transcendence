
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