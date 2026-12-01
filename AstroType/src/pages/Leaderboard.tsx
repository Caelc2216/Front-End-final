import spaceBg from '../assets/space.jpg'
import { useNavigate } from 'react-router'


export default function Leaderboard() {
    const navigator = useNavigate()


    return (
        <div className="flex flex-col items-center justify-center h-screen" style={{ backgroundImage: `url(${spaceBg})`, backgroundSize: 'cover' }}>
            <h1 className="text-4xl font-bold text-white">Leaderboard</h1>
            <p className="text-xl text-white">Coming soon!</p>
            <button className="bg-gray-500 w-[12rem] py-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md mt-4" onClick={() => navigator('/')}>Back to Home</button>
        </div>
    )
}