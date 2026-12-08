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
    const player = usePlayer().session?.player
    

    useEffect(() => {
        const unsubscribe = socket.subscribe((message) => {
            if (message.type === 'roomCreated') {
                setLobbyState({ phase: 'waiting', code: message.code, role: 'host' })
            } 
            else if (message.type === 'roomJoined') {
                setLobbyState({ phase: 'ready', code: message.code, role: 'guest' })
            } 
            else if (message.type === 'error') {
                alert(message.message)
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

    if (!player) {
        return (
            <div className="flex items-center justify-center h-screen w-screen bg-cover" style={{ backgroundImage: `url(${spaceBg})` }}>
                <div className="p-8 bg-gray-900 rounded-2xl">
                    <h1 className="text-white text-[1.5rem] mb-4">You must choose a display name first!</h1>
                    <button className="btn" onClick={() => navigate('/')}>Go to Home</button>
                </div>
            </div>
        )
    }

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
                    <button className="btn" onClick={() => socket.send({ type: 'createRoom', difficulty: difficulty, playerId: player.id })}>Create Lobby</button>
                    <input className="bg-gray-500 w-[12rem] py-[0.5rem] px-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md" placeholder="Enter lobby code" onChange={(e) => setRoomCode(e.target.value.trim().toUpperCase())} value={roomCode} />
                    <button className="btn" onClick={() => socket.send({ type: 'joinRoom', code: roomCode, playerId: player.id })} disabled={roomCode.length !== 6 || socket.status !== 'connected'}>Join Lobby</button>
                </div>
            }
            {lobbyState.phase === 'waiting' &&
                <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
                    <h1 className="text-green-500 font-bold text-[3rem] "> AstroType</h1>
                    <p className="text-white text-[1.2rem]">Waiting for a player to join...</p>
                    <p className="text-white text-[1.2rem]">Lobby Code: {lobbyState.code}</p>
                </div>
            }
            {lobbyState.phase === 'ready' &&
                <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
                    <h1 className="text-green-500 font-bold text-[3rem] "> AstroType</h1>
                    <p className="text-white text-[1.2rem]">Game is ready to start!</p>
                    <p className="text-white text-[1.2rem]">Lobby Code: {lobbyState.code}</p>
                    {lobbyState.role === 'host' &&
                    <button className="btn" disabled={lobbyState.role !== 'host'} onClick={() => {socket.send({ type: 'startGame' })}}>Start Game</button>
                    }
                </div>
            }
        </>
    )
}
