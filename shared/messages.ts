import type { Difficulty } from "./difficulty.ts";

export type ClientMessage =
    { type: 'createRoom', difficulty: Difficulty, token: string | null }
    | { type: 'joinRoom', code: string, token: string | null }
    | { type: 'leaveRoom' }
    | { type: 'startGame' }
    | { type: 'playerUpdate'; score: number, health: number }
    
    
    export type ServerMessage =
    { type: 'roomCreated', code: string }
    | { type: 'roomJoined', code: string }
    | { type: 'error', message: string }
    | { type: 'playerJoined' }
    | { type: 'playerLeft' }
    | { type: 'roomClosed' }
    | { type: 'startGame'; difficulty: Difficulty, countdown: number, duration: number, meteors: ScheduledMeteor[] }
    | { type: 'opponentUpdate', score: number, health: number }
    | { type: 'matchEnded', reason: EndReason, yourScore: number, opponentScore: number, result: 'win' | 'lose' | 'draw' }

export type ScheduledMeteor = {
    id: string,
    word: string,
    x: number,
    spawnAtMs: number

}
export type EndReason = 'time' | 'health' | 'opponentDisconnect'