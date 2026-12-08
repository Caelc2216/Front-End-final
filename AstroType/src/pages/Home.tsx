import { useNavigate } from 'react-router'
import spaceBg from '../assets/space.jpg'
import { useState } from 'react'
import { useSocket } from '../hooks/useSocket'
import { useMutation } from '@tanstack/react-query'
import { usePlayer } from '../hooks/usePlayer'
import { API_URL } from '../api.ts'

export default function Home() {
    const navigate = useNavigate()
    const [difficulty, setDifficulty] = useState('easy')
    const status = useSocket().status
    const { player, setPlayer } = usePlayer()
    const [displayName, setDisplayName] = useState(player?.displayName ?? '')
    const [playerModal, setPlayerModal] = useState(false)

    const createPlayer = useMutation({
        mutationFn: async (displayName: string) => {
            const res = await fetch(`${API_URL}/api/players`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ displayName })
            })
            if (!res.ok) {
                const body = await res.json().catch(() => null)
                throw new Error(body?.error ?? 'Failed to create player')
            }
            return res.json()
        },
        onSuccess: (data) => setPlayer(data),
        onError: (error) => {
            console.error(error)
            alert('Failed to create player. Please try again.')
        }
    })

    return (
        <div className="bg-cover h-screen w-screen" style={{ backgroundImage: `url(${spaceBg})` }}>
            <div className="flex justify-end p-[2rem]">
                <button className="text-white text-[1.2rem] underline" onClick={() => setPlayerModal(true)}>
                    {player ? player.displayName : 'Choose a name'}
                </button>
            </div>
            {playerModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-opacity-50">
                    <div className="p-8 bg-gray-900 rounded-2xl">
                        {player ? (
                            <>
                                <h2 className="text-white text-[1.5rem] mb-4">Playing as {player.displayName}</h2>
                                <div className="flex gap-[1rem]">
                                    <button className="btn" onClick={() => setPlayer(null)}>Switch </button>
                                    <button className="btn" onClick={() => setPlayerModal(false)}>Close</button>
                                </div>
                            </>
                        ) : (
                            <>
                                <h2 className="text-white text-[1.5rem] mb-4">Enter Display Name</h2>
                                <input
                                    type="text"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    className="w-full p-2 mb-4 rounded-md text-white bg-gray-700 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <div className="flex gap-[1rem]">
                                    <button
                                        className="btn"
                                        onClick={() => {
                                            createPlayer.mutate(displayName)
                                            setPlayerModal(false)
                                        }}>
                                        Save
                                    </button>
                                    <button className="btn" onClick={() => setPlayerModal(false)}>Cancel</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
            <div className="flex items-center flex-col gap-[1rem] p-[2rem] justify-center">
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
        </div>
    )
}