import { createServer } from "node:http";
import cors from "cors";
import { loadWords } from "./wordSource.ts";
import { WORDS } from "./words.ts";
import { WebSocketServer, type WebSocket } from "ws";
import { type Difficulty } from "../AstroType/src/types/difficulty.ts";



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

type ClientMessage =
    { type: 'createRoom', difficulty: Difficulty }
    | { type: 'joinRoom', code: string }

type ServerMessage =
    { type: 'roomCreated', code: string }
    | { type: 'roomJoined', code: string }
    | { type: 'error', message: string }
    | { type: 'playerJoined'}
    | { type: 'playerLeft' }
    | { type: 'roomClosed'}

function send(socket: WebSocket, msg: ServerMessage) {
    socket.send(JSON.stringify(msg))
}

type Room = {
    host: WebSocket,
    guest: WebSocket | null,
    difficulty: Difficulty,
}
const rooms: Record<string, Room> = {}

wss.on('connection', (socket) => {
    socket.on('message', (data) => {
        try {
            const message: ClientMessage = JSON.parse(data.toString())
            if (message.type === 'createRoom') {
                let code:string = Math.random().toString(36).substring(2, 8).toUpperCase()
                while (code in rooms) {
                    code = Math.random().toString(36).substring(2, 8).toUpperCase()
                }
                if (code in rooms) {
                    send(socket, { type: 'error', message: 'Room code already exists' })
                    return
                }
                rooms[code] = { host: socket, guest: null, difficulty: message.difficulty }
                send(socket, { type: 'roomCreated', code })
            }
            else if (message.type === 'joinRoom') {
                let code = message.code.trim().toUpperCase()
                // Handle joining a room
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
                send(rooms[code].host, { type: 'playerJoined'})
                send(socket, { type: 'roomJoined', code: code })
            }
        }
        catch (err) {
            socket.send(JSON.stringify({ type: 'error', message: 'An error occurred while processing the message' }))
        }
    })
    socket.on('close', () => {
        console.log('Client disconnected')
        // Remove the client from any room they were in
        for (const [code, room] of Object.entries(rooms)) {
            if (room.host === socket) {
                if (room.guest) {
                    send(room.guest, { type: 'roomClosed' })
                }
                delete rooms[code]
                break
            }
            if (room.guest === socket) {
                room.guest = null
                send(room.host, { type: 'playerLeft' })
                break
            }
        }
    })
})
server.listen(PORT, () => console.log(`Server running on port ${PORT}`))