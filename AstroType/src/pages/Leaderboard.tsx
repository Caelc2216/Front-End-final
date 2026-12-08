import { useQuery } from '@tanstack/react-query'
import spaceBg from '../assets/space.jpg'
import { useNavigate } from 'react-router'
import { API_URL } from '../api'

type LeaderboardEntry = { id: number, displayName: string, wins: number }

export default function Leaderboard() {
    const navigator = useNavigate()
    const { data, isPending, isError } = useQuery({
        queryKey: ['leaderboard'],
        queryFn: async (): Promise<LeaderboardEntry[]> => {
            const res = await fetch(`${API_URL}/api/leaderboard`)
            if (!res.ok) throw new Error('Failed to load leaderboard')
            return res.json()
        }
    })

    return (
        <div className="flex flex-col items-center justify-center h-screen" style={{ backgroundImage: `url(${spaceBg})`, backgroundSize: 'cover' }}>
            <h1 className="text-4xl font-bold text-white">Leaderboard</h1>
            {isPending && <p className="text-white">Loading...</p>}
            {isError && <p className="text-white">Error loading leaderboard.</p>}
            {data && (
                <div className="mt-4 px-[4rem] py-4 bg-gray-800 rounded-lg">
                    <table className="table-auto mt-4 bg-gray-800 text-white rounded-lg">
                        <thead>
                            <tr>
                                <th className="px-4 py-2">Rank</th>
                                <th className="px-4 py-2">Player</th>
                                <th className="px-4 py-2">Score</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((entry: LeaderboardEntry, index: number) => (
                                <tr key={entry.id}>
                                    <td className="border px-4 py-2">{index + 1}</td>
                                    <td className="border px-4 py-2">{entry.displayName}</td>
                                    <td className="border px-4 py-2">{entry.wins}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <button className="bg-gray-500 w-[12rem] py-[0.5rem] hover:bg-gray-600 text-white font-bold rounded-md mt-4" onClick={() => navigator('/')}>Back to Home</button>
        </div>
    )
}