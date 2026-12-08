import { useState } from "react";
import { PlayerContext, type Session } from "./PlayerContext";

const STORAGE_KEY = 'session'

function loadPlayer(): Session | null {
    const json = localStorage.getItem(STORAGE_KEY);
    if (!json) return null;
    try {
        const player = JSON.parse(json);
        if (typeof player.id === 'number' && typeof player.displayName === 'string') {
            return player;
        }
        return null;
    } catch {
        return null;
    }
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const [session, setSessionState] = useState<Session | null>(() => loadPlayer());
    
    function setSession(next: Session | null) {
        setSessionState(next);
        if (next) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } else {
            localStorage.removeItem(STORAGE_KEY);
        } 
    }

    return (
        

        <PlayerContext.Provider value={{ session, setSession }}>
            {children}
        </PlayerContext.Provider>
    );
}