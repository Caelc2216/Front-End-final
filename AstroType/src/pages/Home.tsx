import {useNavigate} from 'react-router'
import spaceBg from '../assets/space.jpg'

export default function Home() {
    const navigate = useNavigate()

    return (
        <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
            <h1 className="text-green-500 font-bold text-[3rem] "> AstroType</h1>
            <button className="bg-gray-500 w-[12rem] py-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md" onClick={() => navigate('/game')}>Play</button>
            <button className="bg-gray-500 w-[12rem] py-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md" onClick={() => navigate('/leaderboard')}>Leaderboard</button>
        </div>
    )
}