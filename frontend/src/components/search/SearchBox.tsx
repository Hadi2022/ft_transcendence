import { Search } from "lucide-react"
import { useEffect, useId, useState } from "react"
import { useTranslation } from "react-i18next"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"

const SEARCH_DEBOUNCE_MS = 300
const MAX_QUERY_LENGTH = 100

type SearchBoxProps = {
    value: string
    onCommit: (value: string) => void
}

export default function SearchBox({ value, onCommit }: SearchBoxProps) {
    const { t } = useTranslation()
    const inputId = useId()

    const [text, setText] = useState(value)
    const [lastValue, setLastValue] = useState(value)

    if (value !== lastValue) {
        setLastValue(value)
        if (value !== text.trim())
            setText(value)
    }

    const debouncedText = useDebouncedValue(text, SEARCH_DEBOUNCE_MS)

    useEffect(() => {
        if (debouncedText !== text) return
        const next = debouncedText.trim()
        if (next !== value)
            onCommit(next)
    }, [debouncedText, text, value, onCommit])

    return (
        <div className="relative">
            <label htmlFor={inputId} className="sr-only">
                { t("search.label") }
            </label>

            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2
                                            size-5 -translate-y-1/2 text-zinc-500" />

            <input 
                id={inputId}
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={MAX_QUERY_LENGTH}
                placeholder={ t("search.placeholder") }
                autoComplete="off"
                className="w-full rounded-md bg-white py-2 pl-10 pr-3 text-zinc-800
                            focus-visible:outline-2 focus-visible:outline-offset-2
                            focus-visible:outline-blue-400" />
        </div>
    )
}