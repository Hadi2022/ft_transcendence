import { io, type Socket } from "socket.io-client"

/*
user:online-list    Replace the entire list of online friends.
user:online         Add a friend to the list.
user:offline        Remove a friend from the list.
*/
export interface ServerToClientEvents {
    "user:online-list": (data: { userIds: string[] }) => void
    "user:online": (data: { userId: string }) => void
    "user:offline": (data: { userId: string }) => void
}

export type PresenceSocket = Socket<ServerToClientEvents>

export function createSocket(): PresenceSocket {
    return io({
        path: "/api/socket.io",
        autoConnect: false,
        withCredentials: true,
        reconnection: true,
  })
}
