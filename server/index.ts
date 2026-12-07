import { createServer } from "node:http";
import cors from "cors";
import { loadWords } from "./wordSource.ts";
import { WORDS } from "./words.ts";
import { WebSocketServer, type WebSocket } from "ws";
import type{ Difficulty } from "../shared/difficulty.ts";
import type{ ClientMessage, ServerMessage } from "../shared/messages.ts";
import { generateSchedule } from "./schedule.ts";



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
    socket.send(JSON.stringify(msg))
}

function leaveCurrentRoom(socket: WebSocket) {
    const code = currentRoom.get(socket)
    if (code) {
        const room = rooms[code]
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
}
const rooms: Record<string, Room> = {}
const currentRoom = new Map<WebSocket, string>() // Maps a socket to the room code they are in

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
                rooms[code] = { host: socket, guest: null, difficulty: message.difficulty }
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
                const meteors = generateSchedule(words, rooms[code].difficulty, 90)
                send(rooms[code].host, { type: 'startGame', difficulty: rooms[code].difficulty, countdown: 3, duration: 90, meteors: meteors })
                send(rooms[code].guest, { type: 'startGame', difficulty: rooms[code].difficulty, countdown: 3, duration: 90, meteors: meteors })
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