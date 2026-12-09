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
            {data && data.length === 0 && (
                <p className="mt-4 text-gray-300">No matches played yet. Be the first!</p>
            )}
            {data && data.length > 0 && (
                <div className="mt-6 w-full max-w-md overflow-x-auto rounded-lg border border-gray-700">
                    <table className="w-full text-left text-sm text-white">
                        <thead className="bg-gray-800 text-xs uppercase tracking-wider text-gray-400">
                            <tr>
                                <th className="px-4 py-3 text-center">Rank</th>
                                <th className="px-4 py-3">Player</th>
                                <th className="px-4 py-3 text-right">Wins</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {data.map((entry, index) => (
                                <tr key={entry.id} className="bg-gray-900/60 transition-colors hover:bg-gray-800">
                                    <td className="px-4 py-3 text-center">
                                            {index + 1}
                                    </td>
                                    <td className="px-4 py-3 font-medium">{entry.displayName}</td>
                                    <td className="px-4 py-3 text-right font-mono">{entry.wins}</td>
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