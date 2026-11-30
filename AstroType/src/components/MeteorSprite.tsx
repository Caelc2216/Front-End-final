import { matchLength, type Meteor } from '../types/Meteor'
import asteroidImg from '../assets/asteroid_no_background.png'


const SIZE_CLASS = { small: 'w-16 h-16 text-sm', medium: 'w-20 h-20', large: 'w-28 h-28 text-lg' }

export default function MeteorSprite({ meteor, typed }: { meteor: Meteor; typed: string }) {
    const correct = matchLength(meteor.word, typed)
    const wrongEnd = Math.min(typed.length, meteor.word.length)
    const extra = typed.slice(meteor.word.length) // typed past the end of the word

    return (
        <div
            className={`absolute -translate-x-1/2 -translate-y-full flex items-center justify-center rounded-full font-mono ${SIZE_CLASS[meteor.size]}`}
            style={{ left: `${meteor.x}%`, top: `${meteor.y}%` }}
        >
            <img src={asteroidImg} alt="Meteor" className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none" />
            <span className="relative z-10 whitespace-nowrap rounded bg-black/60 px-1">
                <span className="text-green-400">{meteor.word.slice(0, correct)}</span>
                <span className="text-red-400 underline">{meteor.word.slice(correct, wrongEnd)}</span>
                <span className="text-white">{meteor.word.slice(wrongEnd)}</span>
                <span className="text-red-400 underline">{extra}</span>
            </span>
        </div>
    )
}