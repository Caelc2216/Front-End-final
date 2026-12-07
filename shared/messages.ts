import type { Difficulty } from "./difficulty.ts";

export type ClientMessage =
    { type: 'createRoom', difficulty: Difficulty }
    | { type: 'joinRoom', code: string }
    | { type: 'leaveRoom' }
    | { type: 'startGame' }


export type ServerMessage =
    { type: 'roomCreated', code: string }
    | { type: 'roomJoined', code: string }
    | { type: 'error', message: string }
    | { type: 'playerJoined' }
    | { type: 'playerLeft' }
    | { type: 'roomClosed' }
    | { type: 'startGame'; difficulty: Difficulty, countdown: number, duration: number, meteors: ScheduledMeteor[] }

export type ScheduledMeteor = {
    id: string,
    word: string,
    x: number,
    spawnAtMs: number
}