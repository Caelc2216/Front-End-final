import { useEffect, useState } from "react";
import { useSocket } from "../hooks/useSocket";
import { DIFFICULTY_SETTINGS, type Difficulty } from "../../../shared/difficulty";
import { useNavigate } from "react-router";
import { usePlayer } from "../hooks/usePlayer";
import { Background } from "../components/Background";
import { Panel } from "../components/Panel";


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


    const status = socket.status
    return (
        <Background className="flex items-center justify-center px-4 py-12">
            <Panel className="w-full max-w-md text-white">
                <h1 className="mb-4 text-center text-4xl font-bold text-green-500 sm:text-5xl">AstroType</h1>
                <div className="flex flex-col items-center gap-4 text-center mb-[1.5rem]">
                <p className="text-lg" role="status">
                    Status: {status === 'connected' ? <span className="text-green-400">Connected</span> : <span className="text-red-400">Disconnected</span>}
                </p>
                </div>
                {status === 'disconnected' && <p className="text-red-400">you are disconnected, try refreshing the page.</p>}
                {lobbyState.phase === 'choose' &&
                    <div className="flex flex-col items-center gap-4 text-center">
                        <h2 className="text-xl font-bold">Private Game Lobby</h2>
                        <label htmlFor="private-difficulty" className="text-lg">Select difficulty to start playing! (Health, Spawn Rate)</label>
                        <select id="private-difficulty" className="bg-gray-500 w-[12rem] py-2 px-2 hover:bg-gray-600 text-white font-bold rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" onChange={(e) => setDifficulty(e.target.value as Difficulty)} value={difficulty}>
                            <option value="easy">Easy ({DIFFICULTY_SETTINGS['easy'].health}, {DIFFICULTY_SETTINGS['easy'].spawnRate / 1000}s)</option>
                            <option value="medium">Medium ({DIFFICULTY_SETTINGS['medium'].health}, {DIFFICULTY_SETTINGS['medium'].spawnRate / 1000}s)</option>
                            <option value="hard">Hard ({DIFFICULTY_SETTINGS['hard'].health}, {DIFFICULTY_SETTINGS['hard'].spawnRate / 1000}s)</option>
                        </select>
                        <button className="btn" onClick={() => { socket.send({ type: 'createRoom', difficulty: difficulty, token: session?.token ?? null }); setError(null) }} disabled={!session || socket.status !== 'connected'}>Create Lobby</button>
                        {!session && <p className="text-gray-300">You must be signed in to create a lobby</p>}
                        {status !== 'connected' && <p className="text-gray-300">You must be connected to create a lobby</p>}
                        {error && <p role="alert" className="text-red-400">{error}</p>}

                        <label htmlFor="lobby-code" className="mt-4 text-lg">Or join an existing lobby with its code:</label>
                        <input
                            id="lobby-code"
                            className="bg-gray-500 w-[12rem] py-2 px-2 hover:bg-gray-600 text-white text-center font-mono font-bold tracking-widest uppercase rounded-md placeholder:text-gray-300 placeholder:tracking-normal placeholder:font-sans"
                            placeholder="ABC123"
                            maxLength={6}
                            autoComplete="off"
                            onChange={(e) => setRoomCode(e.target.value.trim().toUpperCase())}
                            value={roomCode}
                        />
                        <button className="btn" onClick={() => { socket.send({ type: 'joinRoom', code: roomCode, token: session?.token ?? null }); setError(null) }} disabled={roomCode.length !== 6 || socket.status !== 'connected'}>Join Lobby</button>
                        <button className="btn mt-4 bg-transparent border border-gray-500 hover:bg-gray-700" onClick={() => navigate('/')}>Back to Home</button>
                    </div>
                }
                {lobbyState.phase === 'waiting' &&
                    <div className="flex flex-col items-center gap-4 text-center">
                        <p className="text-lg" role="status">Waiting for a player to join...</p>
                        <p className="text-gray-300">Share this code with your opponent:</p>
                        <p className="font-mono text-4xl font-bold tracking-widest select-all">{lobbyState.code}</p>
                        <button className="btn bg-red-700 hover:bg-red-900" onClick={() => { socket.send({ type: 'leaveRoom' }); setLobbyState({ phase: 'choose' }) }}>Leave</button>
                    </div>
                }
                {lobbyState.phase === 'ready' &&
                    <div className="flex flex-col items-center gap-4 text-center">
                        <p className="text-lg" role="status">
                            {lobbyState.role === 'host' ? 'Opponent joined! Start when ready.' : 'Joined! Waiting for the host to start...'}
                        </p>
                        <p className="font-mono text-4xl font-bold tracking-widest">{lobbyState.code}</p>
                        {lobbyState.role === 'host' &&
                            <button className="btn" onClick={() => { socket.send({ type: 'startGame' }) }}>Start Game</button>
                        }
                        <button className="btn bg-red-700 hover:bg-red-900" onClick={() => { socket.send({ type: 'leaveRoom' }); setLobbyState({ phase: 'choose' }) }}>Leave</button>
                    </div>
                }
            </Panel>
        </Background>
    )
}
