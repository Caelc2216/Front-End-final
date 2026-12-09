import { useLocation, useNavigate } from "react-router"
import type { EndReason, ServerMessage } from "../../../shared/messages.ts"
import { useEffect, useState } from "react"
import GameBoard from "../components/GameBoard.tsx"
import { useSocket } from "../hooks/useSocket.ts"
import { DIFFICULTY_SETTINGS } from "../../../shared/difficulty.ts"
import { Background } from "../components/Background.tsx"
import { Panel } from "../components/Panel.tsx"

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

    const { send, subscribe } = useSocket()
    const [opponentScore, setOpponentScore] = useState<number>(0)
    const [opponentHealth, setOpponentHealth] = useState<number>(message?.type === 'startGame' ? DIFFICULTY_SETTINGS[message.difficulty].health : 0)
    const [result, setResult] = useState<{ type: 'matchEnded', reason: EndReason, yourScore: number, opponentScore: number, result: 'win' | 'lose' | 'draw' } | null>(null)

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
            <Background className="flex items-center justify-center px-4">
                <Panel className="flex w-full max-w-md flex-col items-center gap-4 text-center text-white">
                    <h1 className="text-2xl font-bold">No game data</h1>
                    <p>This match isn't available. It may have ended, or the page was refreshed.</p>
                    <button className="btn" onClick={() => navigate('/')}>Go Home</button>
                </Panel>
            </Background>
        )
    }

    if (secLeft > 0) {
        return (
            <Background className="flex items-center justify-center px-4">
                <Panel className="flex w-full max-w-md flex-col items-center gap-4 text-white">
                    <h1 className="text-3xl font-bold">Match starting...</h1>
                    <p className="capitalize">Difficulty: {message.difficulty}</p>
                    <p>Duration: {message.duration} seconds</p>
                    <p className="font-mono text-8xl font-bold" aria-live="polite">{secLeft}</p>
                </Panel>
            </Background>
        )
    }

    return (
        <GameBoard
            mode="match"
            difficulty={message.difficulty}
            durationSec={message.duration}
            meteors={message.meteors}
            opponent={{ score: opponentScore, health: opponentHealth }}
            result={result}
            onStatsChange={(score, health) => send({ type: 'playerUpdate', score, health })}
            onExit={() => { send({ type: 'leaveRoom' }); navigate('/') }}
        />
    )
}
