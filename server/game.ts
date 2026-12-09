import type { Server } from "http"
import { DIFFICULTY_SETTINGS, type Difficulty } from "../shared/difficulty.ts"
import type { ClientMessage, EndReason, ServerMessage } from "../shared/messages.ts"
import { getPlayerIdFromToken } from "./auth.ts"
import { pool } from "./db.ts"
import { generateSchedule } from "./schedule.ts"
import { getWords } from "./wordStore.ts"
import { WebSocketServer, type WebSocket } from 'ws'
const COUNTDOWN_SECONDS = 3
const MATCH_SECONDS = 90

function send(socket: WebSocket, msg: ServerMessage) {
    if (socket.readyState !== socket.OPEN) {
        return
    }
    socket.send(JSON.stringify(msg))
}

function leaveCurrentRoom(socket: WebSocket) {
    const code = currentRoom.get(socket)
    if (code) {
        const room = rooms[code]
        if (room.matchState) {
            endMatch(code, 'opponentDisconnect', socket)
        }
        if (room.host === socket) {
            currentRoom.delete(socket)
            if (room.guest) {
                send(room.guest, { type: 'roomClosed' })
                currentRoom.delete(room.guest)
            }
            delete rooms[code]
        } else if (room.guest === socket) {
            currentRoom.delete(socket)
            room.guest = null
            room.guestId = null
            send(room.host, { type: 'playerLeft' })
        }
    }
}

type Room = {
    host: WebSocket,
    hostId: number,
    guest: WebSocket | null,
    guestId: number | null,
    difficulty: Difficulty,
    matchState: { hostScore: number, hostHealth: number, guestScore: number, guestHealth: number, timerId: NodeJS.Timeout } | null
}
const rooms: Record<string, Room> = {}
const currentRoom = new Map<WebSocket, string>() // Maps a socket to the room code they are in

function endMatch(roomCode: string, reason: EndReason, leaver?: WebSocket) {
    let winnerId: number | null = null
    let winnerSlot: 1 | 2 | null = null
    const room = rooms[roomCode]
    if (!room || !room.matchState) {
        return
    }
    clearTimeout(room.matchState.timerId)
    if (reason === 'opponentDisconnect' && leaver) {
        if (room.host === leaver) {
            send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: 'win' })
            winnerId = room.guestId
            winnerSlot = 2
        }
        else if (room.guest === leaver) {
            send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: 'win' })
            winnerId = room.hostId
            winnerSlot = 1
        }
    }
    else if (reason === 'health') {
        if (room.matchState.hostHealth <= 0) {
            send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: 'lose' })
            send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: 'win' })
            winnerId = room.guestId
            winnerSlot = 2
        }
        else if (room.matchState.guestHealth <= 0) {
            send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: 'win' })
            send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: 'lose' })
            winnerId = room.hostId
            winnerSlot = 1
        }
    }
    else if (reason === 'time') {
        let hostResult: 'win' | 'lose' | 'draw' = 'draw'
        let guestResult: 'win' | 'lose' | 'draw' = 'draw'
        if (room.matchState.hostScore > room.matchState.guestScore) {
            hostResult = 'win'
            guestResult = 'lose'
            winnerId = room.hostId
            winnerSlot = 1
        }
        else if (room.matchState.hostScore < room.matchState.guestScore) {
            hostResult = 'lose'
            guestResult = 'win'
            winnerId = room.guestId
            winnerSlot = 2
        }
        else if (room.matchState.hostScore === room.matchState.guestScore) {
            if (room.matchState.hostHealth > room.matchState.guestHealth) {
                hostResult = 'win'
                guestResult = 'lose'
                winnerId = room.hostId
                winnerSlot = 1
            }
            else if (room.matchState.hostHealth < room.matchState.guestHealth) {
                hostResult = 'lose'
                guestResult = 'win'
                winnerId = room.guestId
                winnerSlot = 2
            }
            else {
                hostResult = 'draw'
                guestResult = 'draw'
            }
        }
        send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: hostResult })
        send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: guestResult })
    }
    pool.query(
        `insert into astrotype.matches
   (player1_id, player2_id, player1_score, player2_score, difficulty, winner_id, winner_slot, end_reason, ended_at)
 values ($1, $2, $3, $4, $5, $6, $7, $8, now())`,
        [room.hostId, room.guestId, room.matchState.hostScore, room.matchState.guestScore, room.difficulty, winnerId, winnerSlot, reason]
    ).catch(err => console.error('Failed to save match:', err))
    room.matchState = null
}

async function resolvePlayer(token: string | null): Promise<number | null | undefined> {
    if (token === null) return null
    const id = await getPlayerIdFromToken(token)
    return id ?? undefined
}

export function setupGameSocket(server: Server) {
    const wss = new WebSocketServer({ server })
    wss.on('connection', (socket) => {
        socket.on('message', async (data) => {
            try {
                const message: ClientMessage = JSON.parse(data.toString())
                if (message.type === 'createRoom') {
                    const playerId = await resolvePlayer(message.token)
                    if (playerId === undefined) {
                        send(socket, { type: 'error', message: 'Session expired, please sign in again' })
                        return
                    }
                    if (playerId === null) {
                        send(socket, { type: 'error', message: 'You must be signed in to host a room' })
                        return
                    }
                    if (currentRoom.has(socket)) {
                        send(socket, { type: 'error', message: 'You are already in a room' })
                        return
                    }
                    let code: string = Math.random().toString(36).substring(2, 8).toUpperCase()
                    while (code in rooms) {
                        code = Math.random().toString(36).substring(2, 8).toUpperCase()
                    }
                    rooms[code] = { host: socket, hostId: playerId, guest: null, guestId: null, difficulty: message.difficulty, matchState: null }
                    currentRoom.set(socket, code)
                    send(socket, { type: 'roomCreated', code })
                }
                else if (message.type === 'joinRoom') {
                    const code = message.code.trim().toUpperCase()
                    const playerId = await resolvePlayer(message.token)
                    if (playerId === undefined) {
                        send(socket, { type: 'error', message: 'Session expired, please sign in again' })
                        return
                    }
                    if (currentRoom.has(socket)) {
                        send(socket, { type: 'error', message: 'You are already in a room' })
                        return
                    }
                    if (code.length !== 6) {
                        send(socket, { type: 'error', message: 'Invalid room code' })
                        return
                    }
                    if (!(code in rooms)) {
                        send(socket, { type: 'error', message: 'Room not found' })
                        return
                    }
                    const room = rooms[code]
                    if (room.host === socket) {
                        send(socket, { type: 'error', message: 'You cannot join your own room' })
                        return
                    }
                    if (playerId !== null && room.hostId === playerId) {
                        send(socket, { type: 'error', message: 'You cannot play against yourself' })
                        return
                    }
                    if (room.guest !== null) {
                        send(socket, { type: 'error', message: 'Room is already full' })
                        return
                    }
                    room.guest = socket
                    room.guestId = playerId
                    currentRoom.set(socket, code)
                    send(room.host, { type: 'playerJoined' })
                    send(socket, { type: 'roomJoined', code })
                }
                else if (message.type === 'leaveRoom') {
                    leaveCurrentRoom(socket)
                }
                else if (message.type === 'startGame') {
                    const code = currentRoom.get(socket)
                    if (!code) {
                        send(socket, { type: 'error', message: 'You are not in a room' })
                        return
                    }
                    if (rooms[code].host !== socket) {
                        send(socket, { type: 'error', message: 'You are not the host of this room' })
                        return
                    }
                    if (!rooms[code].guest) {
                        send(socket, { type: 'error', message: 'There is no guest in this room' })
                        return
                    }

                    if (rooms[code].matchState) {
                        send(socket, { type: 'error', message: 'Match is already in progress' })
                        return
                    }

                    const meteors = generateSchedule(getWords(), rooms[code].difficulty, MATCH_SECONDS)

                    send(rooms[code].host, { type: 'startGame', difficulty: rooms[code].difficulty, countdown: COUNTDOWN_SECONDS, duration: MATCH_SECONDS, meteors: meteors })
                    send(rooms[code].guest, { type: 'startGame', difficulty: rooms[code].difficulty, countdown: COUNTDOWN_SECONDS, duration: MATCH_SECONDS, meteors: meteors })
                    rooms[code].matchState = {
                        hostScore: 0, hostHealth: DIFFICULTY_SETTINGS[rooms[code].difficulty].health, guestScore: 0, guestHealth: DIFFICULTY_SETTINGS[rooms[code].difficulty].health, timerId: setTimeout(() => {
                            endMatch(code, 'time')
                        }, MATCH_SECONDS * 1000 + COUNTDOWN_SECONDS * 1000)
                    }
                }
                else if (message.type === 'playerUpdate') {
                    const code = currentRoom.get(socket)
                    if (!code) {
                        send(socket, { type: 'error', message: 'You are not in a room' })
                        return
                    }
                    if (!rooms[code].matchState) {
                        return
                    }
                    if (rooms[code].host === socket) {
                        rooms[code].matchState.hostScore = message.score
                        rooms[code].matchState.hostHealth = message.health
                        if (rooms[code].guest) {
                            send(rooms[code].guest, { type: 'opponentUpdate', score: message.score, health: message.health })
                        }
                        if (message.health <= 0) {
                            endMatch(code, 'health')
                        }
                    }
                    else if (rooms[code].guest === socket) {
                        rooms[code].matchState.guestScore = message.score
                        rooms[code].matchState.guestHealth = message.health
                        send(rooms[code].host, { type: 'opponentUpdate', score: message.score, health: message.health })
                        if (message.health <= 0) {
                            endMatch(code, 'health')
                        }
                    }
                }
            }
            catch (err) {
                socket.send(JSON.stringify({ type: 'error', message: 'An error occurred while processing the message' }))
            }
        })
        socket.on('close', () => {
            leaveCurrentRoom(socket)
        })
    })
}