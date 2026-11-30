import { useEffect, useRef, useState } from 'react'
import { createMeteor, matchLength, type Meteor } from '../types/Meteor'
import MeteorSprite from './MeteorSprite'
import spaceBg from '../assets/space.jpg'
import pinkSpaceBg from '../assets/pink-space.jpg'

export default function GameBoard() {
    const [theme, setTheme] = useState<'space' | 'pink-space'>('space')
    const meteorsRef = useRef<Meteor[]>([])
    const [meteors, setMeteors] = useState<Meteor[]>([])
    const [input, setInput] = useState<string>('')

    function updateMeteors(next: Meteor[]) {
        meteorsRef.current = next
        setMeteors(next)
    }

    useEffect(() => {
        let frameId: number
        let last = performance.now()

        function tick(now: number) {
            const delta_time = Math.min((now - last) / 1000, 0.1)
            last = now

            const moved = meteorsRef.current.map(meteor => ({
                ...meteor,
                y: meteor.y + meteor.speed * delta_time
            }))

            const hitBase = moved.filter(meteor => meteor.y >= 100)
            const alive = moved.filter(meteor => meteor.y < 100)

            updateMeteors(alive)
            frameId = requestAnimationFrame(tick) // RequestAnimationFrame tells the browser to call the function before it draws the next frame.
        }

        frameId = requestAnimationFrame(tick)

        return () => {
            cancelAnimationFrame(frameId)
        }
    }, [])

    useEffect(() => {
        const id = setInterval(() => {
            updateMeteors([...meteorsRef.current, createMeteor()])
        }, 2000)
        return () => clearInterval(id)
    }, [])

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
            // Feature 2: add points here
        }
    }

    return (
        <div className="flex flex-col h-screen bg-slate-900">
            <div className="relative flex-1 overflow-hidden" style={{ backgroundImage: `url(${theme === 'space' ? spaceBg : pinkSpaceBg})`, backgroundSize: 'cover' }}>
                {meteors.map(m => (
                    <MeteorSprite key={m.id} meteor={m} typed={m.id === target?.id ? input : ''} />
                ))}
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