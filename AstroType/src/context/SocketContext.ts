import { createContext } from "react"
import type { ClientMessage, ServerMessage } from "../../../shared/messages.ts"

export type SocketStatus = 'connecting' | 'connected' | 'disconnected'
export type Listener = (msg: ServerMessage) => void

export type SocketContextValue = {
    status: SocketStatus
    send: (msg: ClientMessage) => void
    subscribe: (listener: Listener) => () => void
}

export const SocketContext = createContext<SocketContextValue | null>(null)
