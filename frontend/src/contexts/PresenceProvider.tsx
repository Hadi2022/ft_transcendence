import { useEffect, useState, type ReactNode } from "react"
import { createSocket } from "../services/socket"
import {
    PresenceContext,
    type PresenceStatus,
} from "./PresenceContext"

interface PresenceProviderProps {
    children: ReactNode
    userId: string | null
}

interface PresenceState {
    userId: string | null
    isConnected: boolean
    isReady: boolean
    onlineUserIds: ReadonlySet<string>
}

function createEmptyState(userId: string | null): PresenceState {
    return {
        userId,
        isConnected: false,
        isReady: false,
        onlineUserIds: new Set<string>(),
    }
}

export default function PresenceProvider({
    children,
    userId,
}: PresenceProviderProps) {
    const [state, setState] = useState<PresenceState>(
        () => createEmptyState(null)
    )

    useEffect(() => {
        if (userId === null) return

        const socket = createSocket()
        let active = true

        function handleConnect() {
            if (!active) return

            setState({
                ...createEmptyState(userId),
                isConnected: true,
            })
        }

        function handleDisconnect() {
            if (!active) return

            setState(createEmptyState(userId))
        }

        function handleConnectError() {
            if (!active) return

            setState(createEmptyState(userId))
        }

        function handleOnlineList(data: { userIds: string[] }) {
            if (!active) return

            setState({
                userId,
                isConnected: true,
                isReady: true,
                onlineUserIds: new Set(data.userIds),
            })
        }

        function handleUserOnline(data: { userId: string }) {
            if (!active) return

            setState((previous) => {
                if (previous.userId !== userId || !previous.isConnected)
                    return previous

                const onlineUserIds = new Set(previous.onlineUserIds)
                onlineUserIds.add(data.userId)

                return {
                    ...previous,
                    onlineUserIds,
                }
            })
        }

        function handleUserOffline(data: { userId: string }) {
            if (!active) return

            setState((previous) => {
                if (previous.userId !== userId || !previous.isConnected)
                    return previous

                const onlineUserIds = new Set(previous.onlineUserIds)
                onlineUserIds.delete(data.userId)

                return {
                    ...previous,
                    onlineUserIds,
                }
            })
        }

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("connect_error", handleConnectError)

        socket.on("user:online-list", handleOnlineList)
        socket.on("user:online", handleUserOnline)
        socket.on("user:offline", handleUserOffline)

        socket.connect()

        return () => {
            active = false

            socket.off("connect", handleConnect)
            socket.off("disconnect", handleDisconnect)
            socket.off("connect_error", handleConnectError)

            socket.off("user:online-list", handleOnlineList)
            socket.off("user:online", handleUserOnline)
            socket.off("user:offline", handleUserOffline)

            socket.disconnect()
        }
    }, [userId])

    const currentState =
        userId !== null && state.userId === userId
        ? state
        : createEmptyState(userId)

    function getPresence(targetUserId: string): PresenceStatus {
        if (!currentState.isConnected || !currentState.isReady)
            return "unknown"

        if (currentState.onlineUserIds.has(targetUserId))
            return "online"

        return "offline"
    }

    return (
        <PresenceContext.Provider
            value={{
                isConnected: currentState.isConnected,
                isReady: currentState.isReady,
                onlineUserIds: currentState.onlineUserIds,
                getPresence,
            }}
        >
            {children}
        </PresenceContext.Provider>
    )
}
