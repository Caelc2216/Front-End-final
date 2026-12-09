import { OAuth2Client } from 'google-auth-library'
import { randomBytes } from 'node:crypto'
import { pool } from './db.ts'
import type {IncomingMessage} from 'node:http'

const googleClient = new OAuth2Client()

export async function verifyGoogleToken(idToken: string) {
    const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
    })
    const payload = ticket.getPayload()
    if (!payload) throw new Error('No payload in Google token')
    return {
        googleId: payload.sub,
        displayName: payload.name ?? 'Unknown',
        avatarUrl: payload.picture ?? null,
    }
}

export async function createSession(playerId: number): Promise<string> {
    const token = randomBytes(32).toString('hex')
    await pool.query('INSERT INTO astrotype.sessions (token, player_id) VALUES ($1, $2)', [token, playerId])
    return token
}

export async function getPlayerIdFromToken(token: string): Promise<number | null> {
    const result = await pool.query('SELECT player_id FROM astrotype.sessions WHERE token = $1', [token])
    if (result.rows.length === 0) {
        return null
    }
    return result.rows[0].player_id
}

export async function getPlayerIdFromRequest(req: IncomingMessage): Promise<number | null> {
    const token = getTokenFromRequest(req)
    if (!token) {
        return null
    }
    return getPlayerIdFromToken(token)
}

export function getTokenFromRequest(req: IncomingMessage): string | null {
    const header = req.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
        return null
    }
    const token = header.slice('Bearer '.length)
    return token
}