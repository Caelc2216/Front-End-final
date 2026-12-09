import type { IncomingMessage, ServerResponse } from "http"
import { getWords } from "./wordStore.ts"
import { pool } from "./db.ts"
import { createSession, getPlayerIdFromRequest, getTokenFromRequest, verifyGoogleToken } from "./auth.ts"

function readJson(req: IncomingMessage): Promise<unknown> {
    return new Promise((resolve, reject) => {
        let body = ''
        req.on('data', chunk => { body += chunk })
        req.on('end', () => {
            try {
                const json = JSON.parse(body)
                resolve(json)
            }
            catch (err) {
                reject(err)
            }
        })
        req.on('error', reject)
    })
}


function sendJson(res: ServerResponse, status: number, body: unknown) {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
}

function validateDisplayName(value: unknown): string | null {
    if (typeof value !== 'string') return null
    const name = value.trim()
    if (name.length === 0 || name.length > MAX_NAME_LENGTH) return null
    return name
}

const MAX_NAME_LENGTH = 20

export async function handleRequest(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? '/', `http://${req.headers.host}`)

    if (url.pathname === '/api/words' && req.method === 'GET') {
        sendJson(res, 200, getWords())
        return
    }
    if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
        try {
            pool.query(
                'select p.id, p.display_name, count(*)::int as wins from astrotype.matches m join astrotype.players p on p.id = m.winner_id group by p.id, p.display_name order by wins desc limit 10;')
                .then(result => {
                    sendJson(res, 200, result.rows.map(row => ({
                        id: row.id,
                        displayName: row.display_name,
                        wins: row.wins
                    })))
                })
        } catch (err) {
            console.error('DB query failed:', err)
            sendJson(res, 500, { error: 'Database error' })
        }
        return
    }
    if (url.pathname === '/api/auth/google' && req.method === 'POST') {
        let json: unknown
        try {
            json = await readJson(req)
        } catch {
            sendJson(res, 400, { error: 'Invalid JSON' })
            return
        }
        if (typeof json !== 'object' || json === null || !('credential' in json) || typeof json.credential !== 'string') {
            sendJson(res, 400, { error: 'credential must be a string' })
            return
        }

        let googleUser
        try {
            googleUser = await verifyGoogleToken(json.credential)
        } catch (error) {
            console.error('Google token verification failed:', error)
            sendJson(res, 401, { error: 'Invalid Google credential' })
            return
        }

        try {
            const result = await pool.query(
                `insert into astrotype.players (google_id, display_name, avatar_url)
                    values ($1, $2, $3)
                    on conflict (google_id) do update set avatar_url = excluded.avatar_url
                    returning id, display_name, avatar_url`,
                [googleUser.googleId, googleUser.displayName.slice(0, 20), googleUser.avatarUrl]
            )
            const row = result.rows[0]
            const token = await createSession(row.id)
            sendJson(res, 200, { token, player: { id: row.id, displayName: row.display_name, avatarUrl: row.avatar_url } })
        } catch (err) {
            console.error('Login failed:', err)
            sendJson(res, 500, { error: 'Database error' })
        }
        return
    }
    if (url.pathname === '/api/players/me' && req.method === 'PATCH') {
        const playerId = await getPlayerIdFromRequest(req)
        if (!playerId) {
            sendJson(res, 401, { error: 'Not signed in' })
            return
        }
        let json: unknown
        try {
            json = await readJson(req)
        } catch {
            sendJson(res, 400, { error: 'Invalid JSON' })
            return
        }
        if (typeof json !== 'object' || json === null) {
            sendJson(res, 400, { error: 'Invalid JSON' })
            return
        }
        const displayName = validateDisplayName((json as any).displayName)
        if (!displayName) {
            sendJson(res, 400, { error: 'Invalid display name' })
            return
        }
        try {
            const result = await pool.query(
                'update astrotype.players set display_name = $1 where id = $2 returning id, display_name, avatar_url',
                [displayName, playerId]
            )
            if (result.rows.length === 0) {
                sendJson(res, 404, { error: 'Player not found' })
                return
            }
            const row = result.rows[0]
            sendJson(res, 200, { id: row.id, displayName: row.display_name, avatarUrl: row.avatar_url })
            return
        } catch (err) {
            console.error('Failed to update display name:', err)
            sendJson(res, 500, { error: 'Database error' })
            return
        }
    }
    if (url.pathname == '/api/players/me/matches' && req.method === 'GET') {
        const playerId = await getPlayerIdFromRequest(req)
        if (!playerId) {
            sendJson(res, 401, { error: 'Not signed in' })
            return
        }
        try {
            const result = await pool.query(
                `select
                  m.id,
                  m.difficulty,
                  m.end_reason,
                  m.ended_at,
                  case when m.player1_id = $1 then m.player1_score else m.player2_score end as my_score,
                  case when m.player1_id = $1 then m.player2_score else m.player1_score end as opponent_score,
                  coalesce(opp.display_name, 'Guest') as opponent_name,
                  case
                    when m.winner_slot is null then 'draw'
                    when (m.winner_slot = 1 and m.player1_id = $1)
                      or (m.winner_slot = 2 and m.player2_id = $1) then 'win'
                    else 'lose'
                  end as result
                from astrotype.matches m
                left join astrotype.players opp
                  on opp.id = case when m.player1_id = $1 then m.player2_id else m.player1_id end
                where m.player1_id = $1 or m.player2_id = $1
                order by m.ended_at desc
                limit 20`, [playerId]
            )
            if (result.rows.length === 0) {
                sendJson(res, 200, [])
                return
            }
            sendJson(res, 200, result.rows)
            return
        } catch (err) {
            console.error('Failed to fetch matches:', err)
            sendJson(res, 500, { error: 'Database error' })
            return
        }
    }
    if (url.pathname === '/api/auth/logout' && req.method === 'POST') {
        const token = getTokenFromRequest(req)
        if (!token) {
            sendJson(res, 401, { error: 'Not signed in' })
            return
        }
        try {
            await pool.query('delete from astrotype.sessions where token = $1', [token])
            sendJson(res, 200, { message: 'Logged out' })
            return
        } catch (err) {
            console.error('Failed to log out:', err)
            sendJson(res, 500, { error: 'Database error' })
            return
        }
    }
    sendJson(res, 404, { error: 'Not Found' })
}