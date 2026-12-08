import { useState } from "react";
import { PlayerContext, type Player } from "./PlayerContext";

function loadPlayer(): Player | null {
    const playerJson = localStorage.getItem('player');
    if (!playerJson) return null;
    try {
        const player = JSON.parse(playerJson);
        if (typeof player.id === 'number' && typeof player.displayName === 'string') {
            return player;
        }
        return null;
    } catch {
        return null;
    }
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const [player, setPlayerState] = useState<Player | null>(() => loadPlayer());
    
    function setPlayer(player: Player | null) {
        setPlayerState(player);
        if (player) {
            localStorage.setItem('player', JSON.stringify(player));
        } else {
            localStorage.removeItem('player');
        } 
    }

    return (
        

        <PlayerContext.Provider value={{ player, setPlayer }}>
            {children}
        </PlayerContext.Provider>
    );
}