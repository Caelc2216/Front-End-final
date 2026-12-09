import { useNavigate } from 'react-router'
import { useState } from 'react'
import { useSocket } from '../hooks/useSocket'
import { useMutation } from '@tanstack/react-query'
import { usePlayer } from '../hooks/usePlayer'
import { API_URL } from '../api.ts'
import type { Player, Session } from '../context/PlayerContext.ts'
import { GoogleLogin } from '@react-oauth/google'
import { Background } from '../components/Background.tsx'

export default function Home() {
    const FALLBACK_AVATAR = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'
    const navigate = useNavigate()
    const [difficulty, setDifficulty] = useState('easy')
    const status = useSocket().status
    const { session, setSession } = usePlayer()
    const [displayName, setDisplayName] = useState(session?.player.displayName ?? '')
    const [playerModal, setPlayerModal] = useState(false)

    const login = useMutation({
        mutationFn: async (idToken: string): Promise<Session> => {
            const res = await fetch(`${API_URL}/api/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: idToken })
            })
            if (!res.ok) throw new Error('Login failed')
            return res.json()
        },
        onSuccess: (data) => {
            setSession({ token: data.token, player: { id: data.player.id, displayName: data.player.displayName, avatarUrl: data.player.avatarUrl } })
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
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.token}` }
            })
            if (!res.ok) throw new Error('Logout failed')
        },
        onSettled: () => {
            setSession(null)
        }
    })

    return (
        <Background>
            <div className="flex justify-end p-[2rem]">
                <img
                    src={session?.player.avatarUrl ?? FALLBACK_AVATAR}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_AVATAR) e.currentTarget.src = FALLBACK_AVATAR
                    }}
                    alt="Player Avatar"
                    className="w-12 h-12 rounded-full mr-[1rem]"
                />
                <button className="text-white text-[1.2rem] underline" onClick={() => setPlayerModal(true)}>
                    {session ? session.player.displayName : 'Login'}
                </button>
            </div>
            {playerModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-opacity-50">
                    <div className="p-[2rem] bg-gray-900 rounded-2xl">
                        {session ? (
                            <>
                                <div className="flex items-center justify-center mb-[1rem]">
                                    <h2 className="text-white text-[1.5rem] mb-4">Playing as {session.player.displayName}</h2>
                                    <button className="btn w-auto px-4 mx-[2rem]" onClick={() => navigate('/profile')}>View Profile</button>
                                </div>
                                <form onSubmit={(e) => {
                                    e.preventDefault()
                                    rename.mutate(displayName)
                                }}>
                                    <input type="text" placeholder="display name" className="bg-gray-700 text-white p-[0.5rem] rounded-md mb-4" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                                    <button className="btn" type="submit" disabled={rename.isPending}>
                                        Update
                                    </button>
                                </form>
                                {rename.isError && <p className="text-red-500 mt-2">{rename.error instanceof Error ? rename.error.message : 'Failed to rename player'}</p>}
                                <br />
                                <div className="flex gap-[1rem]">
                                    <button className="btn bg-red-700 hover:bg-red-900" onClick={() => { logout.mutate(); setPlayerModal(false) }} disabled={logout.isPending}>Sign Out</button>
                                    <button className="btn" onClick={() => setPlayerModal(false)}>Close</button>
                                </div>
                            </>
                        ) : (
                            <>
                                <GoogleLogin onSuccess={(credentialResponse) => {
                                    if (credentialResponse.credential) {
                                        login.mutate(credentialResponse.credential)
                                        setPlayerModal(false)
                                    }
                                }} onError={() => {
                                    alert('Login Failed')
                                }} />
                                {login.isError && <p className="text-red-500 mt-2">{login.error instanceof Error ? login.error.message : 'Login failed'}</p>}
                                <button className="btn mt-4" onClick={() => setPlayerModal(false)}>Cancel</button>

                            </>
                        )}
                    </div>
                </div>
            )
            }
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
        </Background>
    )
}