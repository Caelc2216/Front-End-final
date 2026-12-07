import { useEffect, useRef, useState } from 'react'
import { createMeteor, matchLength, type Meteor } from '../types/Meteor'
import MeteorSprite from './MeteorSprite'
import spaceBg from '../assets/space.jpg'
import pinkSpaceBg from '../assets/pink-space.jpg'
import { useNavigate } from 'react-router'
import { DIFFICULTY_SETTINGS } from '../../../shared/difficulty.ts'
import type { Difficulty } from "../../../shared/difficulty.ts";
import type { ScheduledMeteor } from '../../../shared/messages.ts'

const DAMAGE = { small: 5, medium: 10, large: 20 }
const POINTS = { small: 10, medium: 20, large: 40 }

type GameBoardProps =
    { mode: 'solo'; words: readonly string[]; difficulty: Difficulty }
    | { mode: 'match'; meteors: ScheduledMeteor[]; difficulty: Difficulty; durationSec: number }

export default function GameBoard(props: GameBoardProps) {
    const theme = 'space' // TODO: add theme selection
    // const [theme, setTheme] = useState<'space' | 'pink-space'>('space')
    const meteorsRef = useRef<Meteor[]>([])
    const [meteors, setMeteors] = useState<Meteor[]>([])
    const settings = DIFFICULTY_SETTINGS[props.difficulty]
    const [input, setInput] = useState<string>('')
    const [health, setHealth] = useState(settings.health)
    const [score, setScore] = useState(0)
    const healthRef = useRef(settings.health)
    const [gameOver, setGameOver] = useState(false)
    const [timeLeft, setTimeLeft] = useState(props.mode === 'match' ? props.durationSec : 0)
    const [endReason, setEndReason] = useState<'time' | 'health' | null>(null)

    const navigator = useNavigate()


    function updateMeteors(next: Meteor[]) {
        meteorsRef.current = next
        setMeteors(next)
    }

    const schedule = props.mode === 'match' ? props.meteors : []
    const durationMS = props.mode === 'match' ? props.durationSec * 1000 : Infinity

    useEffect(() => {
        let frameId: number
        let last = performance.now()
        const start = performance.now()
        let nextIndex = 0

        function tick(now: number) {
            const delta_time = Math.min((now - last) / 1000, 0.1)
            last = now

            const elapsedMS = (now - start)
            while (nextIndex < schedule.length && schedule[nextIndex].spawnAtMs <= elapsedMS) {
                const s = schedule[nextIndex]
                const meteor = { ...createMeteor(s.word), id: s.id, x: s.x }
                updateMeteors([...meteorsRef.current, meteor])
                nextIndex++
            }

            const remainingTime = durationMS - elapsedMS
            setTimeLeft(Math.max(0, Math.ceil(remainingTime / 1000)))

            if (remainingTime <= 0) {
                setGameOver(true)
                setEndReason('time')
                return
            }

            const moved = meteorsRef.current.map(meteor => ({
                ...meteor,
                y: meteor.y + meteor.speed * delta_time
            }))

            const hitBase = moved.filter(meteor => meteor.y >= 100)
            const alive = moved.filter(meteor => meteor.y < 100)

            updateMeteors(alive)
            if (hitBase.length > 0) {
                const totalDamage = hitBase.reduce((sum, meteor) => sum + DAMAGE[meteor.size], 0)
                healthRef.current -= totalDamage
                if (healthRef.current <= 0) {
                    healthRef.current = 0
                    setHealth(0)
                    setGameOver(true)
                    setEndReason('health')
                    return
                }
                setHealth(healthRef.current)
            }
            frameId = requestAnimationFrame(tick)
        }

        // RequestAnimationFrame tells the browser to call the function before it draws the next frame.
        frameId = requestAnimationFrame(tick)

        return () => {
            cancelAnimationFrame(frameId)
        }
    }, [])

    useEffect(() => {
        if (gameOver || props.mode !== 'solo') return
        const words = props.words
        const id = setInterval(() => {
            const word = words[Math.floor(Math.random() * words.length)]
            updateMeteors([...meteorsRef.current, createMeteor(word)])
        }, settings.spawnRate)
        return () => clearInterval(id)
    }, [gameOver, props, settings.spawnRate])

    const candidates = input ? meteors.filter(m => m.word.startsWith(input)) : []
    const lowest = (list: Meteor[]) =>
        list.reduce<Meteor | null>((best, m) => (best === null || m.y > best.y ? m : best), null)

    let target = lowest(candidates)
    const isError = input.length > 0 && target === null

    if (isError) {
        // Fall back to the meteor matching the most correct letters
        const best = Math.max(0, ...meteors.map(m => matchLength(m.word, input)))
        if (best > 0) target = lowest(meteors.filter(m => matchLength(m.word, input) === best))
    }

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        const value = e.target.value.toLowerCase().trim()
        setInput(value)
        const hit = meteorsRef.current
            .filter(m => m.word === value)
            .sort((a, b) => b.y - a.y)[0]
        if (hit) {
            updateMeteors(meteorsRef.current.filter(m => m.id !== hit.id))
            setInput('')
            setScore(s => s + POINTS[hit.size])
        }
    }

    function formatTime(totalSec: number): string {
        const minutes = Math.floor(totalSec / 60)
        const seconds = totalSec % 60
        return `${minutes}:${seconds.toString().padStart(2, '0')}`
    }

    return (
        <div className="flex flex-col h-screen bg-slate-900">
            <div className="flex flex-col p-4 gap-4">
                <div className="flex gap-4">
                    <span className="text-white">Difficulty: {props.difficulty}</span>
                    <span className="text-white">Score: {score}</span>
                </div>
                <div className="flex items-center gap-4 px-4">
                    <div className="flex-1">
                        <span className="text-white">Your Health:</span>
                        <div style={{ width: `${health / settings.health * 100}%` }} className="h-2 bg-green-500 transition-all rounded-2xl" />
                    </div>
                    {props.mode === 'match' && (
                        <>
                            <div className=" shrink-0 font-mono text-[1.5rem] ">
                                {gameOver && endReason === 'time' && <span className="text-white">Time's up!</span>}
                                {gameOver && endReason === 'health' && <span className="text-white">You lost!</span>}
                                {!gameOver &&
                                    <span className="text-white">{formatTime(timeLeft)}</span>
                                }
                            </div>
                            <div className="flex-1 flex flex-col items-end text-right">
                                <span className="text-white">Opponent Health:</span>
                                <div style={{ width: '100%' }} className="h-2 bg-red-500 transition-all rounded-2xl" />
                            </div>
                        </>
                    )}
                </div>
            </div>
            <div className="relative flex-1 overflow-hidden" style={{ backgroundImage: `url(${theme === 'space' ? spaceBg : pinkSpaceBg})`, backgroundSize: 'cover' }}>
                {meteors.map(m => (
                    <MeteorSprite key={m.id} meteor={m} typed={m.id === target?.id ? input : ''} />
                ))}
                {gameOver && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-black/70 text-white">
                        <h2 className="text-4xl font-bold">Game Over</h2>
                        <p className="text-2xl">Final score: {score}</p>
                        <button onClick={() => navigator('/')} className="bg-gray-500 hover:bg-gray-600 px-6 py-2 rounded-md font-bold">
                            Main Menu
                        </button>
                    </div>
                )}
                <div className="absolute bottom-0 w-full h-1 bg-red-500" /> {/* base line */}
            </div>
            <input
                autoFocus
                value={input}
                onChange={handleChange}
                className={`m-4 p-2 rounded text-xl font-mono bg-slate-800 outline-none border-2 ${isError ? 'border-red-500 text-red-400' : 'border-slate-600 text-white'}`}
            />
        </div>
    )
}