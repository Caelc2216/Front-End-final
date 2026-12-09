import { useQuery } from "@tanstack/react-query"
import type { EndReason } from "../../../shared/messages"
import { usePlayer } from "../hooks/usePlayer"
import { API_URL } from "../api"
import { useNavigate } from "react-router"
import { Background } from "../components/Background"
import { useTheme } from "../hooks/useTheme"
import { isThemeId, THEMES } from "../theme"


type MatchHistoryEntry = {
    id: number,
    difficulty: string,
    end_reason: EndReason,
    ended_at: string,
    my_score: number,
    opponent_score: number | null
    opponent_name: string | null
    result: 'win' | 'lose' | 'draw'
}

const RESULT_STYLES: Record<MatchHistoryEntry['result'], string> = {
    win: 'bg-green-500/20 text-green-400',
    lose: 'bg-red-500/20 text-red-400',
    draw: 'bg-gray-500/20 text-gray-300',
}


function reasonLabel(match: MatchHistoryEntry) {
    if (match.end_reason === 'time') return 'Time Up'
    if (match.end_reason === 'health' && match.result === 'lose') return 'You died'
    if (match.end_reason === 'health' && match.result === 'win') return 'Opponent died'
    if (match.end_reason === 'opponentDisconnect' && match.result === 'win') return 'Opponent Left'
    if (match.end_reason === 'opponentDisconnect' && match.result === 'lose') return 'You Left'
    return 'Draw'
}

export default function Profile() {
    const navigate = useNavigate()
    const { session, setSession } = usePlayer()
    const themeContext = useTheme()
    const { data, isPending, isError } = useQuery({
        queryKey: ['matches', session?.player.id],
        queryFn: async (): Promise<MatchHistoryEntry[]> => {
            const response = await fetch(`${API_URL}/api/players/me/matches`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session?.token}`
                }
            })
            if (response.status === 401) {
                setSession(null)
                throw new Error('Not signed in')
            }
            if (!response.ok) {
                throw new Error(`Failed to fetch matches: ${response.statusText}`)
            }
            return response.json()
        }
    })

    if (!session) {
        return null
    }


    return (
        <Background>
            <div className="flex justify-end">
                <p className="text-white m-[1rem]">Background</p>
                <select className="bg-gray-700 text-white rounded-md p-[0.5rem] m-[1rem]" value={themeContext.theme ?? 'space'} onChange={(e) => {
                    const newTheme = e.target.value
                    if (isThemeId(newTheme)) {
                        themeContext.setTheme(newTheme)
                    }
                }}>
                    {Object.entries(THEMES).map(([id, t]) => (
                        <option key={id} value={id}>{t.label}</option>
                    ))}
                </select>
            </div>
            <div className="flex flex-col items-center justify-center h-screen text-white">
                <h1 className="text-4xl font-bold mb-4">Profile</h1>
                <div className="mb-4">
                    <p className="text-lg">Welcome, {session.player.displayName}!</p>
                </div>
                <div>
                    <h2 className="text-lg font-bold">Match History:</h2>
                    {isPending && <p>Loading matches...</p>}
                    {isError && <p>Error loading matches.</p>}
                    {data && data.length === 0 && <p>No matches found.</p>}
                    {data && data.length > 0 && (
                        <div className="w-full overflow-x-auto rounded-lg border border-gray-700">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-800 text-xs uppercase tracking-wider text-gray-400">
                                    <tr>
                                        <th className="px-4 py-3">Date</th>
                                        <th className="px-4 py-3">Opponent</th>
                                        <th className="hidden px-4 py-3 md:table-cell">Difficulty</th>
                                        <th className="hidden px-4 py-3 md:table-cell">Ended By</th>
                                        <th className="px-4 py-3 text-right">Score</th>
                                        <th className="px-4 py-3 text-center">Result</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700">
                                    {data.map((match) => (
                                        <tr key={match.id} className="bg-gray-900/60 transition-colors hover:bg-gray-800">
                                            <td className="px-4 py-3 text-gray-300">{new Date(match.ended_at).toLocaleDateString()}</td>
                                            <td className="px-4 py-3 font-medium">{match.opponent_name}</td>
                                            <td className="hidden px-4 py-3 capitalize md:table-cell">{match.difficulty}</td>
                                            <td className="hidden px-4 py-3 text-gray-400 md:table-cell">{reasonLabel(match)}</td>
                                            <td className="px-4 py-3 text-right font-mono">
                                                {match.my_score} <span className="text-gray-500">–</span> {match.opponent_score}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${RESULT_STYLES[match.result]}`}>
                                                    {match.result}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                <button className="btn mt-[2rem]" onClick={() => navigate('/')}>Back to Home</button>
            </div>
        </Background>
    )
}