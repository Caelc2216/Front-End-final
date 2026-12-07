import { createServer } from "node:http";
import cors from "cors";
import { loadWords } from "./wordSource.ts";
import { WORDS } from "./words.ts";
import { WebSocketServer, type WebSocket } from "ws";
import { DIFFICULTY_SETTINGS, type Difficulty } from "../shared/difficulty.ts";
import type { ClientMessage, ServerMessage } from "../shared/messages.ts";
import { generateSchedule } from "./schedule.ts";
import type { EndReason } from "../shared/messages.ts";



const PORT: number = 3000;
const corsMiddleware = cors()
let words = WORDS;
loadWords().then(w => { words = w })
setInterval(() => {
    loadWords().then(w => { words = w })
}, 10 * 60 * 1000) // Refresh 10 minutes
const server = createServer((req, res) => {
    corsMiddleware(req, res, () => {
        const url = new URL(req.url ?? '/', `http://${req.headers.host}`)
        if (url.pathname === '/api/words' && req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(words));
            return;
        }
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ "error": "Not Found" }));
    });
});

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
            send(room.host, { type: 'playerLeft' })
        }
    }
}

type Room = {
    host: WebSocket,
    guest: WebSocket | null,
    difficulty: Difficulty,
    matchState: { hostScore: number, hostHealth: number, guestScore: number, guestHealth: number, timerId: NodeJS.Timeout } | null
}
const rooms: Record<string, Room> = {}
const currentRoom = new Map<WebSocket, string>() // Maps a socket to the room code they are in

function endMatch(roomCode: string, reason: EndReason, leaver?: WebSocket) {
    const room = rooms[roomCode]
    if (!room || !room.matchState) {
        return
    }
    clearTimeout(room.matchState.timerId)
    if (reason === 'opponentDisconnect' && leaver) {
        if (room.host === leaver) {
            send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: 'win' })
        }
        else if (room.guest === leaver) {
            send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: 'win' })
        }
    }
    else if (reason === 'health') {
        if (room.matchState.hostHealth <= 0) {
            send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: 'lose' })
            send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: 'win' })
        }
        else if (room.matchState.guestHealth <= 0) {
            send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: 'win' })
            send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: 'lose' })
        }
    }
    else if (reason === 'time') {
        let hostResult: 'win' | 'lose' | 'draw' = 'draw'
        let guestResult: 'win' | 'lose' | 'draw' = 'draw'
        if (room.matchState.hostScore > room.matchState.guestScore) {
            hostResult = 'win'
            guestResult = 'lose'
        }
        else if (room.matchState.hostScore < room.matchState.guestScore) {
            hostResult = 'lose'
            guestResult = 'win'
        }
        else if (room.matchState.hostScore === room.matchState.guestScore) {
            if (room.matchState.hostHealth > room.matchState.guestHealth) {
                hostResult = 'win'
                guestResult = 'lose'
            }
            else if (room.matchState.hostHealth < room.matchState.guestHealth) {
                hostResult = 'lose'
                guestResult = 'win'
            }
            else {
                hostResult = 'draw'
                guestResult = 'draw'
            }
        }
        send(room.host, { type: 'matchEnded', reason, yourScore: room.matchState.hostScore, opponentScore: room.matchState.guestScore, result: hostResult })
        send(room.guest!, { type: 'matchEnded', reason, yourScore: room.matchState.guestScore, opponentScore: room.matchState.hostScore, result: guestResult })
    }
    room.matchState = null
}

wss.on('connection', (socket) => {
    socket.on('message', (data) => {
        try {
            const message: ClientMessage = JSON.parse(data.toString())
            if (message.type === 'createRoom') {
                if (currentRoom.has(socket)) {
                    send(socket, { type: 'error', message: 'You are already in a room' })
                    return
                }
                let code: string = Math.random().toString(36).substring(2, 8).toUpperCase()
                while (code in rooms) {
                    code = Math.random().toString(36).substring(2, 8).toUpperCase()
                }
                if (code in rooms) {
                    send(socket, { type: 'error', message: 'Room code already exists' })
                    return
                }
                rooms[code] = { host: socket, guest: null, difficulty: message.difficulty, matchState: null }
                send(socket, { type: 'roomCreated', code })
                currentRoom.set(socket, code)
            }
            else if (message.type === 'joinRoom') {
                let code = message.code.trim().toUpperCase()
                // Handle joining a room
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
                // Add logic for joining a room
                if (rooms[code].host === socket) {
                    send(socket, { type: 'error', message: 'You cannot join your own room' })
                    return
                }
                if (rooms[code].guest !== null) {
                    send(socket, { type: 'error', message: 'Room is already full' })
                    return
                }
                rooms[code].guest = socket
                currentRoom.set(socket, code)
                send(rooms[code].host, { type: 'playerJoined' })
                send(socket, { type: 'roomJoined', code: code })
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