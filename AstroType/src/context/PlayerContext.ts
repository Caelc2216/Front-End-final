import { createContext } from "react"

export type Session = {
    token: string,
    player: Player
}

export type Player = {
    id: number, 
    displayName: string,
    avatarUrl: string | null
}

export type PlayerContextValue = {
    session: Session | null,
    setSession: (s: Session | null) => void
}

export const PlayerContext = createContext<PlayerContextValue | null>(null)
