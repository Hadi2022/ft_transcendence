import { createContext } from "react"

export type PresenceStatus = "online" | "offline" | "unknown"

/*
    isConnected     indicates whether an active connection to Socket.IO exists.
    isReady         indicates whether the full presence list has been received 
                    and is ready for use.
    onlineUserIds   contains the identifiers of connected friends.
    getPresence     allows for directly querying the status of a friend.
*/
export interface PresenceContextValue {
    isConnected: boolean
    isReady: boolean
    onlineUserIds: ReadonlySet<string>
    getPresence: (userId: string) => PresenceStatus
}

export const PresenceContext =
    createContext<PresenceContextValue | null>(null)
