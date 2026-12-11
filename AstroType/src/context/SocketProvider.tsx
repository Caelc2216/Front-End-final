import { useEffect, useRef, useState, type ReactNode } from "react"
import type { ClientMessage, ServerMessage } from "../../../shared/messages.ts"
import { SocketContext, type Listener, type SocketStatus } from "./SocketContext.ts"

const WS_URL = import.meta.env.VITE_WS_URL ?? `ws://${window.location.hostname}:3000/ws`

export function SocketProvider({ children }: { children: ReactNode }) {
    const socketRef = useRef<WebSocket | null>(null)
    const listenersRef = useRef<Listener[]>([])
    const [status, setStatus] = useState<SocketStatus>('connecting')

    useEffect(() => {
        const socket = new WebSocket(WS_URL)
        socketRef.current = socket

        socket.onopen = () => setStatus('connected')
        socket.onclose = () => setStatus('disconnected')
        socket.onmessage = (event) => {
            const msg: ServerMessage = JSON.parse(event.data)
            listenersRef.current.forEach(listener => listener(msg))
        }

        return () => socket.close()
    }, [])

    function send(msg: ClientMessage) {
        const socket = socketRef.current
        if (!socket || socket.readyState !== WebSocket.OPEN) {
            console.warn('Socket not open, message dropped', msg)
            return
        }
        socket.send(JSON.stringify(msg))
    }

    function subscribe(listener: Listener) {
        listenersRef.current.push(listener)
        return () => {
            listenersRef.current = listenersRef.current.filter(l => l !== listener)
        }
    }

    return (
        <SocketContext.Provider value={{ status, send, subscribe }}>
            {children}
        </SocketContext.Provider>
    )
}
