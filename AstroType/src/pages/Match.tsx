import { useLocation, useNavigate } from "react-router"
import type { EndReason, ServerMessage } from "../../../shared/messages.ts"
import { useEffect, useState } from "react"
import spaceBg from '../assets/space.jpg'
import GameBoard from "../components/GameBoard.tsx"
import { useSocket } from "../hooks/useSocket.ts"
import { DIFFICULTY_SETTINGS } from "../../../shared/difficulty.ts"

export default function Match() {
    const message = useLocation().state as ServerMessage | undefined
    

    const navigate = useNavigate()
    const [secLeft, setSecLeft] = useState<number>(message?.type === 'startGame' ? message.countdown : 0)
    
    
    useEffect(() => {
        if (secLeft <= 0) return
        const id = setTimeout(() => {
            setSecLeft(s => s - 1)
        }, 1000)
        return () => clearTimeout(id)
    }, [secLeft])
    
    const {send, subscribe} = useSocket()
    const [opponentScore, setOpponentScore] = useState<number>(0)
    const [opponentHealth, setOpponentHealth] = useState<number>(message?.type === 'startGame' ? DIFFICULTY_SETTINGS[message.difficulty].health : 0)
    const [result, setResult] = useState<{type: 'matchEnded', reason: EndReason, yourScore: number, opponentScore: number, result: 'win' | 'lose' | 'draw' } | null>(null)

    useEffect(() => {
        const unsubscribe = subscribe((message) => {
            if (message.type === 'opponentUpdate') {
                setOpponentScore(message.score)
                setOpponentHealth(message.health)
            }
            else if (message.type === 'matchEnded') {
                setResult(message)
            }
        })
        return unsubscribe
    }, [subscribe])


    if (message?.type !== 'startGame') {
        return (
            <div>
                <h1>Error</h1>
                <p>No game data available.</p>
                <button onClick={() => navigate('/')}>Go Home</button>
            </div>
        )
    }
    return (
        <>
            {secLeft > 0 &&
                <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
                    <h3 className="text-white text-3xl font-bold">Match Starts in {message.countdown} seconds!</h3>
                    <p className="text-white">Difficulty: {message.difficulty}</p>
                    <p className="text-white">Game Duration: {message.duration} seconds</p>
                    <div className="flex justify-center items-center w-20 h-20 rounded-full text-white text-2xl font-bold">
                        <p className="text-white text-9xl">{secLeft}</p>
                    </div>
                </div>
            }
            {secLeft <= 0 && <GameBoard mode="match" difficulty={message.difficulty} durationSec={message.duration} meteors={message.meteors} opponent={{ score: opponentScore, health: opponentHealth }} result={result} onStatsChange={(score, health) => send({ type: 'playerUpdate', score, health })} onExit={() => {send({ type: 'leaveRoom'}); navigate('/');}} />}
        </>
    )
}