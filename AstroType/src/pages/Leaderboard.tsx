import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { API_URL } from '../api'
import { Background } from '../components/Background'
import { Panel } from '../components/Panel'

type LeaderboardEntry = { id: number, displayName: string, wins: number }

const RANK_STYLES = [
    'bg-yellow-500/20 text-yellow-300', // 1st: gold
    'bg-gray-300/20 text-gray-200',     // 2nd: silver
    'bg-orange-600/20 text-orange-300', // 3rd: bronze
]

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
        <Background className="flex items-center justify-center px-4 py-12">
            <Panel className="flex w-full max-w-md flex-col items-center gap-4 text-white">
                <h1 className="text-4xl font-bold">Leaderboard</h1>
                {isPending && <p role="status">Loading...</p>}
                {isError && <p role="alert" className="text-red-400">Couldn't load the leaderboard. Is the server running?</p>}
                {data && data.length === 0 && (
                    <p className="text-gray-300">No matches played yet. Be the first!</p>
                )}
                {data && data.length > 0 && (
                    <div className="w-full overflow-x-auto rounded-lg border border-gray-700">
                        <table className="w-full text-left text-sm">
                            <caption className="sr-only">Top 10 players by wins</caption>
                            <thead className="bg-gray-800 text-xs uppercase tracking-wider text-gray-400">
                                <tr>
                                    <th scope="col" className="px-4 py-3 text-center">Rank</th>
                                    <th scope="col" className="px-4 py-3">Player</th>
                                    <th scope="col" className="px-4 py-3 text-right">Wins</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700">
                                {data.map((entry, index) => (
                                    <tr key={entry.id} className="bg-gray-900/60 transition-colors hover:bg-gray-800">
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-block w-8 rounded-full py-1 text-xs font-bold ${RANK_STYLES[index] ?? 'text-gray-400'}`}>
                                                {index + 1}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-medium">{entry.displayName}</td>
                                        <td className="px-4 py-3 text-right font-mono">{entry.wins}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <button className="btn" onClick={() => navigator('/')}>Back to Home</button>
            </Panel>
        </Background>
    )
}
