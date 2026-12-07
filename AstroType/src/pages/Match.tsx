import { useLocation, useNavigate } from "react-router"
import type { ServerMessage } from "../../../shared/messages.ts"
import { useEffect, useState } from "react"
import spaceBg from '../assets/space.jpg'
import GameBoard from "../components/GameBoard.tsx"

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
            {secLeft <= 0 && <GameBoard mode="match" difficulty={message.difficulty} durationSec={message.duration} meteors={message.meteors} />}
        </>
    )
}