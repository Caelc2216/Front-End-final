import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import cors from "cors";
import { loadWords } from "./wordSource.ts";
import { WORDS } from "./words.ts";
import { WebSocketServer, type WebSocket } from "ws";
import { DIFFICULTY_SETTINGS, type Difficulty } from "../shared/difficulty.ts";
import type { ClientMessage, ServerMessage } from "../shared/messages.ts";
import { generateSchedule } from "./schedule.ts";
import type { EndReason } from "../shared/messages.ts";
import { pool } from "./db.ts";
import { createSession, getPlayerIdFromRequest, getPlayerIdFromToken, verifyGoogleToken } from "./auth.ts";



const PORT: number = 3000;
const corsMiddleware = cors()
let words = WORDS;
loadWords().then(w => { words = w })
setInterval(() => {
    loadWords().then(w => { words = w })
}, 10 * 60 * 1000) // Refresh 10 minutes

pool.query('select now()')
    .then(result => console.log('DB connected at', result.rows[0].now))
    .catch(err => console.error('DB connection failed:', err.message))

function readJson(req: IncomingMessage): Promise<unknown> {
    return new Promise((resolve, reject) => {
        let body = ''
        req.on('data', chunk => { body += chunk })
        req.on('end', () => {
            try {
                const json = JSON.parse(body)
                resolve(json)
            }
            catch (err) {
                reject(err)
            }
        })
        req.on('error', reject)
    })
}


function sendJson(res: ServerResponse, status: number, body: unknown) {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
}

function validateDisplayName(value: unknown): string | null {
    if (typeof value !== 'string') return null
    const name = value.trim()
    if (name.length === 0 || name.length > MAX_NAME_LENGTH) return null
    return name
}

const MAX_NAME_LENGTH = 20

const server = createServer((req, res) => {
    corsMiddleware(req, res, async () => {
        const url = new URL(req.url ?? '/', `http://${req.headers.host}`)

        if (url.pathname === '/api/words' && req.method === 'GET') {
            sendJson(res, 200, words)
            return
        }
        if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
            try {
                pool.query(
                    'select p.id, p.display_name, count(*)::int as wins from astrotype.matches m join astrotype.players p on p.id = m.winner_id group by p.id, p.display_name order by wins desc limit 10;')
                    .then(result => {
                        sendJson(res, 200, result.rows.map(row => ({
                            id: row.id,
                            displayName: row.display_name,
                            wins: row.wins
                        })))
                    })
            } catch (err) {
                console.error('DB query failed:', err)
                sendJson(res, 500, { error: 'Database error' })
            }
            return
        }
        if (url.pathname === '/api/auth/google' && req.method === 'POST') {
            let json: unknown
            try {
                json = await readJson(req)
            } catch {
                sendJson(res, 400, { error: 'Invalid JSON' })
                return
            }
            if (typeof json !== 'object' || json === null || !('credential' in json) || typeof json.credential !== 'string') {
                sendJson(res, 400, { error: 'credential must be a string' })
                return
            }

            let googleUser
            try {
                googleUser = await verifyGoogleToken(json.credential)
            } catch (error) {
                console.error('Google token verification failed:', error)
                sendJson(res, 401, { error: 'Invalid Google credential' })
                return
            }

            try {
                const result = await pool.query(
                    `insert into astrotype.players (google_id, display_name, avatar_url)
                    values ($1, $2, $3)
                    on conflict (google_id) do update set avatar_url = excluded.avatar_url
                    returning id, display_name, avatar_url`,
                    [googleUser.googleId, googleUser.displayName.slice(0, 20), googleUser.avatarUrl]
                )
                const row = result.rows[0]
                const token = await createSession(row.id)
                sendJson(res, 200, { token, player: { id: row.id, displayName: row.display_name, avatarUrl: row.avatar_url } })
            } catch (err) {
                console.error('Login failed:', err)
                sendJson(res, 500, { error: 'Database error' })
            }
            return
        }
        if (url.pathname === '/api/players/me' && req.method === 'PATCH') {
            const playerId = await getPlayerIdFromRequest(req)
            if (!playerId) {
                sendJson(res, 401, { error: 'Not signed in' })
                return
            }
            let json: unknown
            try {
                json = await readJson(req)
            } catch {
                sendJson(res, 400, { error: 'Invalid JSON' })
                return
            }
            if (typeof json !== 'object' || json === null) {
                sendJson(res, 400, { error: 'Invalid JSON' })
                return
            }
            const displayName = validateDisplayName((json as any).displayName)
            if (!displayName) {
                sendJson(res, 400, { error: 'Invalid display name' })
                return
            }
            try {
                const result = await pool.query(
                    'update astrotype.players set display_name = $1 where id = $2 returning id, display_name, avatar_url',
                    [displayName, playerId]
                )
                if (result.rows.length === 0) {
                    sendJson(res, 404, { error: 'Player not found' })
                    return
                }
                const row = result.rows[0]
                sendJson(res, 200, { id: row.id, displayName: row.display_name, avatarUrl: row.avatar_url })
                return
            } catch (err) {
                console.error('Failed to update display name:', err)
                sendJson(res, 500, { error: 'Database error' })
                return
            }
        }
        sendJson(res, 404, { error: 'Not Found' })
    })
})

const wss = new WebSocketServer({ server })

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
                const COUNTDOWN_SECONDS = 3
                const MATCH_SECONDS = 90

                if (rooms[code].matchState) {
                    send(socket, { type: 'error', message: 'Match is already in progress' })
                    return
                }

                const meteors = generateSchedule(words, rooms[code].difficulty, MATCH_SECONDS)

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
server.listen(PORT, () => console.log(`Server running on port ${PORT}`))