export type Difficulty = 'easy' | 'medium' | 'hard'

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
    | { type: 'startGame'; difficulty: Difficulty}