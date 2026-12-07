import {useNavigate} from 'react-router'
import spaceBg from '../assets/space.jpg'
import { useState } from 'react'
import { useSocket } from '../hooks/useSocket'

export default function Home() {
    const navigate = useNavigate()
    const [difficulty, setDifficulty] = useState('easy')
    const status = useSocket().status

    return (
        <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
            <h1 className="text-green-500 font-bold text-[3rem] "> AstroType</h1>
            <p className="text-white text-[1.2rem]">Status: {status == 'connected' ? <span className="text-green-500">Connected</span> : <span className="text-red-500">Disconnected</span>}</p>
            <p className="text-white text-[1.2rem]">Select difficulty to start playing!</p>
            <select className="bg-gray-500 w-[12rem] py-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md" onChange={(e) => setDifficulty(e.target.value)} value={difficulty}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
            </select>
            <button className="btn" onClick={() => navigate(`/game?difficulty=${difficulty}`)}>Play</button>
            <button className="btn" onClick={() => navigate(`/private`)}>Private</button>
            <button className="btn" onClick={() => navigate('/leaderboard')}>Leaderboard</button>
        </div>
    )
}