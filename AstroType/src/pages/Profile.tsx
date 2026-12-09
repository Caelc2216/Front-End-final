import { useQuery } from "@tanstack/react-query"
import type { EndReason } from "../../../shared/messages"
import { usePlayer } from "../hooks/usePlayer"
import { API_URL } from "../api"
import { useNavigate } from "react-router"
import { Background } from "../components/Background"
import { useTheme } from "../hooks/useTheme"
import { isThemeId, THEMES } from "../theme"
import { Panel } from "../components/Panel"

const FALLBACK_AVATAR = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'

type MatchHistoryEntry = {
    id: number,
    difficulty: string,
    end_reason: EndReason,
    ended_at: string,
    my_score: number,
    opponent_score: number
    opponent_name: string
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
    const { data, isPending, isError, error } = useQuery({
        queryKey: ['matches', session?.player.id],
        queryFn: async (): Promise<MatchHistoryEntry[]> => {
            const response = await fetch(`${API_URL}/api/players/me/matches`, {
                headers: { 'Authorization': `Bearer ${session?.token}` }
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

    // Derived during render from the query data (no extra state needed)
    const wins = data?.filter(m => m.result === 'win').length ?? 0
    const losses = data?.filter(m => m.result === 'lose').length ?? 0
    const draws = data?.filter(m => m.result === 'draw').length ?? 0

    return (
        <Background className="px-4 py-12">
            <Panel className="mx-auto flex w-full max-w-4xl flex-col gap-6 text-white">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                        <img
                            src={session.player.avatarUrl ?? FALLBACK_AVATAR}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                                if (e.currentTarget.src !== FALLBACK_AVATAR) e.currentTarget.src = FALLBACK_AVATAR
                            }}
                            alt=""
                            className="h-16 w-16 rounded-full"
                        />
                        <div>
                            <h1 className="text-3xl font-bold">{session.player.displayName}</h1>
                            {data && <p className="text-gray-300">{wins}W · {losses}L · {draws}D</p>}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <label htmlFor="theme-select">Background</label>
                        <select
                            id="theme-select"
                            className="rounded-md bg-gray-700 p-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            value={themeContext.theme}
                            onChange={(e) => {
                                const newTheme = e.target.value
                                if (isThemeId(newTheme)) {
                                    themeContext.setTheme(newTheme)
                                }
                            }}
                        >
                            {Object.entries(THEMES).map(([id, t]) => (
                                <option key={id} value={id}>{t.label}</option>
                            ))}
                        </select>
                    </div>
                </header>

                <section className="flex flex-col gap-3" aria-labelledby="history-title">
                    <h2 id="history-title" className="text-xl font-bold">Match History</h2>
                    {isPending && <p role="status">Loading matches...</p>}
                    {isError && <p role="alert" className="text-red-400">{error.message}</p>}
                    {data && data.length === 0 && <p className="text-gray-300">No matches yet. Play a private match!</p>}
                    {data && data.length > 0 && (
                        <div className="w-full overflow-x-auto rounded-lg border border-gray-700">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-800 text-xs uppercase tracking-wider text-gray-400">
                                    <tr>
                                        <th scope="col" className="px-4 py-3">Date</th>
                                        <th scope="col" className="px-4 py-3">Opponent</th>
                                        <th scope="col" className="hidden px-4 py-3 md:table-cell">Difficulty</th>
                                        <th scope="col" className="hidden px-4 py-3 md:table-cell">Ended By</th>
                                        <th scope="col" className="px-4 py-3 text-right">Score</th>
                                        <th scope="col" className="px-4 py-3 text-center">Result</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700">
                                    {data.map((match) => (
                                        <tr key={match.id} className="bg-gray-900/60 transition-colors hover:bg-gray-800">
                                            <td className="px-4 py-3 text-gray-300">{new Date(match.ended_at).toLocaleDateString()}</td>
                                            <td className="px-4 py-3 font-medium">{match.opponent_name}</td>
                                            <td className="hidden px-4 py-3 capitalize md:table-cell">{match.difficulty}</td>
                                            <td className="hidden px-4 py-3 text-gray-300 md:table-cell">{reasonLabel(match)}</td>
                                            <td className="px-4 py-3 text-right font-mono">
                                                {match.my_score} <span className="text-gray-400" aria-label="to">–</span> {match.opponent_score}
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
                </section>

                <button className="btn self-center" onClick={() => navigate('/')}>Back to Home</button>
            </Panel>
        </Background>
    )
}
