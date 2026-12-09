import { useEffect, useState } from "react";
import { useSocket } from "../hooks/useSocket";
import { type Difficulty } from "../../../shared/difficulty";
import spaceBg from '../assets/space.jpg'
import { useNavigate } from "react-router";
import { usePlayer } from "../hooks/usePlayer";


type LobbyState =
    | { phase: 'choose' }
    | { phase: 'waiting'; code: string; role: 'host' }
    | { phase: 'ready'; code: string; role: 'host' | 'guest' }

export default function Private() {
    const socket = useSocket()
    const [difficulty, setDifficulty] = useState<Difficulty>('easy')
    const [roomCode, setRoomCode] = useState<string>('')
    const [lobbyState, setLobbyState] = useState<LobbyState>({ phase: 'choose' })
    const navigate = useNavigate()
    const { session } = usePlayer()
    const [error, setError] = useState<string | null>(null)


    useEffect(() => {
        const unsubscribe = socket.subscribe((message) => {
            if (message.type === 'roomCreated') {
                setLobbyState({ phase: 'waiting', code: message.code, role: 'host' })
            }
            else if (message.type === 'roomJoined') {
                setLobbyState({ phase: 'ready', code: message.code, role: 'guest' })
            }
            else if (message.type === 'error') {
                setError(message.message)
            }
            else if (message.type === 'playerJoined') {
                setLobbyState((prev) => {
                    if (prev.phase === 'waiting') {
                        return { phase: 'ready', code: prev.code, role: prev.role }
                    }
                    return prev
                })
            }
            else if (message.type === 'playerLeft') {
                setLobbyState((prev) => {
                    if (prev.phase === 'ready') {
                        return { phase: 'waiting', code: prev.code, role: 'host' }
                    }
                    return prev
                })
            }
            else if (message.type === 'roomClosed') {
                setLobbyState({ phase: 'choose' })
            }
            else if (message.type === 'startGame') {
                navigate(`/match`, { state: message })
            }
        })
        return unsubscribe
    }, [socket.subscribe])

    useEffect(() => {
        socket.send({ type: 'leaveRoom' })
    }, [socket.send])

    return (
        <>
            {lobbyState.phase === 'choose' &&
                <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
                    <h1 className="text-green-500 font-bold text-[3rem] "> AstroType</h1>
                    <p className="text-white text-[1.2rem]">Private Game Lobby</p>
                    <p className="text-white text-[1.2rem]">Select difficulty to start playing!</p>
                    <select className="bg-gray-500 w-[12rem] py-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md" onChange={(e) => setDifficulty(e.target.value as Difficulty)} value={difficulty}>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                    </select>
                    <button className="btn" onClick={() => { socket.send({ type: 'createRoom', difficulty: difficulty, token: session?.token ?? null }), setError(null) }} disabled={!session || socket.status !== 'connected'}>Create Lobby</button>
                    {!session && <p className="text-white text-[1.2rem]">You must be signed in to create a lobby</p>}
                    {error && <p className="text-red-500 text-[1.2rem]">{error}</p>}
                    <br></br>
                    <p className="text-white text-[1.2rem]">Or join an existing lobby by entering the code below:</p>
                    <input className="bg-gray-500 w-[12rem] py-[0.5rem] px-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md" placeholder="Enter lobby code" onChange={(e) => setRoomCode(e.target.value.trim().toUpperCase())} value={roomCode} />
                    <button className="btn" onClick={() => { socket.send({ type: 'joinRoom', code: roomCode, token: session?.token ?? null }), setError(null) }} disabled={roomCode.length !== 6 || socket.status !== 'connected'}>Join Lobby</button>
                </div>
            }
            {lobbyState.phase === 'waiting' &&
                <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
                    <h1 className="text-green-500 font-bold text-[3rem] "> AstroType</h1>
                    <p className="text-white text-[1.2rem]">Waiting for a player to join...</p>
                    <p className="text-white text-[1.2rem]">Lobby Code: {lobbyState.code}</p>
                    <button className="btn bg-red-700 hover:bg-red-900" onClick={() => { socket.send({ type: 'leaveRoom' }); setLobbyState({ phase: 'choose' }) }}>Leave</button>
                </div>
            }
            {lobbyState.phase === 'ready' &&
                <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
                    <h1 className="text-green-500 font-bold text-[3rem] "> AstroType</h1>
                    <p className="text-white text-[1.2rem]">Game is ready to start!</p>
                    <p className="text-white text-[1.2rem]">Lobby Code: {lobbyState.code}</p>
                    <button className="btn bg-red-700 hover:bg-red-900" onClick={() => { socket.send({ type: 'leaveRoom' }); setLobbyState({ phase: 'choose' }) }}>Leave</button>
                    {lobbyState.role === 'host' &&
                        <button className="btn" disabled={lobbyState.role !== 'host'} onClick={() => { socket.send({ type: 'startGame' }) }}>Start Game</button>
                    }
                </div>
            }
        </>
    )
}
