import { createContext } from "react"

export type Player = {
    id: number, 
    displayName: string
}

export type PlayerContextValue = {
    player: Player | null
    setPlayer: (player: Player | null) => void
}

export const PlayerContext = createContext<PlayerContextValue | null>(null)
