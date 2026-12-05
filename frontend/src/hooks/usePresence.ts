import { useContext } from "react"
import { PresenceContext } from "../contexts/PresenceContext"

export function usePresence() {
    const context = useContext(PresenceContext)

    if (context === null) {
        throw new Error(
            "usePresence must be used within a PresenceProvider"
        )
    }

    return context
}
