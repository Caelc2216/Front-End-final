import { useNavigate } from 'react-router'
import { useState } from 'react'
import { useSocket } from '../hooks/useSocket'
import { useMutation } from '@tanstack/react-query'
import { usePlayer } from '../hooks/usePlayer'
import { API_URL } from '../api.ts'
import type { Player, Session } from '../context/PlayerContext.ts'
import { GoogleLogin } from '@react-oauth/google'
import { Background } from '../components/Background.tsx'
import { Panel } from '../components/Panel.tsx'
import { DIFFICULTY_SETTINGS } from '../../../shared/difficulty.ts'

export default function Home() {
    const FALLBACK_AVATAR = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'
    const navigate = useNavigate()
    const [difficulty, setDifficulty] = useState('easy')
    const status = useSocket().status
    const { session, setSession } = usePlayer()
    const [displayName, setDisplayName] = useState(session?.player.displayName ?? '')
    const [playerModal, setPlayerModal] = useState(false)
    const [googleError, setGoogleError] = useState<string | null>(null)

    const login = useMutation({
        mutationFn: async (idToken: string): Promise<Session> => {
            const res = await fetch(`${API_URL}/api/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: idToken })
            })
            if (!res.ok) {
                const body = await res.json().catch(() => null)
                throw new Error(body?.error ?? 'Login failed')
            }
            return res.json()
        },
        onSuccess: (data) => {
            setSession({ token: data.token, player: { id: data.player.id, displayName: data.player.displayName, avatarUrl: data.player.avatarUrl } })
            setPlayerModal(false)
        }
    })

    const rename = useMutation({
        mutationFn: async (newName: string): Promise<Player> => {
            if (!session) throw new Error('Not logged in')
            const res = await fetch(`${API_URL}/api/players/me`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.token}` },
                body: JSON.stringify({ displayName: newName })
            })
            if (!res.ok) {
                const body = await res.json().catch(() => null)
                throw new Error(body?.error ?? 'Failed to rename player')
            }
            return res.json()
        }, onSuccess: (player) => {
            if (session) {
                setSession({ ...session, player: player })
                setPlayerModal(false)
            }
        }
    })

    const logout = useMutation({
        mutationFn: async () => {
            if (!session) throw new Error('Not logged in')
            const res = await fetch(`${API_URL}/api/auth/logout`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${session.token}` }
            })
            if (!res.ok) throw new Error('Logout failed')
        },
        onSettled: () => {
            setSession(null)
            setPlayerModal(false)
        }
    })

    function openPlayerModal() {
        setDisplayName(session?.player.displayName ?? '')
        setPlayerModal(true)
    }

    return (
        <Background className="flex flex-col px-4">
            <div className="flex items-center justify-end gap-3 py-4 sm:p-8">
                <img
                    src={session?.player.avatarUrl ?? FALLBACK_AVATAR}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_AVATAR) e.currentTarget.src = FALLBACK_AVATAR
                    }}
                    alt=""
                    className="w-12 h-12 rounded-full"
                />
                <button className="text-white text-lg underline rounded focus-visible:outline-2 focus-visible:outline-white" onClick={openPlayerModal}>
                    {session ? session.player.displayName : 'Login'}
                </button>
            </div>
            {playerModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setPlayerModal(false)}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="player-modal-title"
                        className="w-full max-w-md rounded-2xl bg-gray-900 p-6 sm:p-8 text-white"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {session ? (
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
                                    <h2 id="player-modal-title" className="text-2xl">Playing as {session.player.displayName}</h2>
                                    <button className="btn w-auto px-4" onClick={() => navigate('/profile')}>View Profile</button>
                                </div>
                                <form className="flex flex-col items-center gap-2 sm:flex-row" onSubmit={(e) => {
                                    e.preventDefault()
                                    rename.mutate(displayName)
                                }}>
                                    <label htmlFor="display-name" className="sr-only">Display name</label>
                                    <input
                                        id="display-name"
                                        type="text"
                                        placeholder="Display name"
                                        maxLength={20}
                                        className="w-full flex-1 rounded-md bg-gray-700 p-2 text-white"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                    />
                                    <button className="btn w-auto px-4" type="submit" disabled={rename.isPending}>
                                        Update
                                    </button>
                                </form>
                                {rename.isError && <p role="alert" className="text-red-400">{rename.error.message}</p>}
                                <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                                    <button className="btn bg-red-700 hover:bg-red-900" onClick={() => logout.mutate()} disabled={logout.isPending}>Sign Out</button>
                                    <button className="btn" onClick={() => setPlayerModal(false)}>Close</button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-4">
                                <h2 id="player-modal-title" className="text-2xl">Sign in</h2>
                                <GoogleLogin
                                    onSuccess={(credentialResponse) => {
                                        setGoogleError(null)
                                        if (credentialResponse.credential) {
                                            login.mutate(credentialResponse.credential)
                                        }
                                    }}
                                    onError={() => setGoogleError('Google sign-in failed. Please try again.')}
                                />
                                {login.isPending && <p role="status">Signing in...</p>}
                                {login.isError && <p role="alert" className="text-red-400">{login.error.message}</p>}
                                {googleError && <p role="alert" className="text-red-400">{googleError}</p>}
                                <button className="btn" onClick={() => setPlayerModal(false)}>Cancel</button>
                            </div>
                        )}
                    </div>
                </div>
            )}
            <main className="flex flex-1 items-center justify-center pb-16">
                <Panel className="w-full max-w-md">
                    <div className="flex flex-col items-center gap-4 text-white">
                        <h1 className="text-green-500 font-bold text-4xl sm:text-5xl">AstroType</h1>
                        <p className="text-lg" role="status">
                            Status: {status === 'connected' ? <span className="text-green-400">Connected</span> : <span className="text-red-400">Disconnected</span>}
                        </p>
                        {status === 'disconnected' && <p className="text-red-400">you are disconnected, try refreshing the page.</p>}
                        <label htmlFor="difficulty" className="text-lg">Select difficulty to start playing! (Health, Spawn Rate)</label>
                        <select id="difficulty" className="bg-gray-500 w-[12rem] py-2 px-2 hover:bg-gray-600 text-white font-bold rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" onChange={(e) => setDifficulty(e.target.value)} value={difficulty}>
                            <option value="easy">Easy ({DIFFICULTY_SETTINGS['easy'].health}, {DIFFICULTY_SETTINGS['easy'].spawnRate/1000}s)</option>
                            <option value="medium">Medium ({DIFFICULTY_SETTINGS['medium'].health}, {DIFFICULTY_SETTINGS['medium'].spawnRate/1000}s)</option>
                            <option value="hard">Hard ({DIFFICULTY_SETTINGS['hard'].health}, {DIFFICULTY_SETTINGS['hard'].spawnRate/1000}s)</option>
                        </select>
                        <button className="btn" onClick={() => navigate(`/game?difficulty=${difficulty}`)}>Solo Practice</button>
                        <button className="btn" onClick={() => navigate('/private')}>Private Match</button>
                        <button className="btn" onClick={() => navigate('/leaderboard')}>Leaderboard</button>
                    </div>
                </Panel>
            </main>
        </Background>
    )
}
