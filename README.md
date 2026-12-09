# AstroType

A competitive typing game. Meteors carrying words fall toward your base; type a word to destroy its meteor before it hits. Play solo, or challenge a friend to a synchronized 1v1 match through a private room code. Matches are saved and ranked on a leaderboard.

<!-- Optional: add a screenshot or GIF of a match here. -->

## Technologies

| Area | Used for |
|---|---|
| React + TypeScript (Vite) | UI, components, hooks, shared types with the server |
| Tailwind CSS v4 | All styling |
| React Router | Pages: Home, Solo game, Private lobby, Match, Leaderboard |
| TanStack Query | `useQuery` for words and the leaderboard; `useMutation` for login and renaming |
| React Context | Shared WebSocket connection (`SocketProvider`) and signed-in session (`PlayerProvider`) |
| WebSockets (`ws`) | Rooms, synchronized match start/end, live opponent score and health |
| Node.js 24 (no framework) | HTTP API + WebSocket server, run directly from TypeScript |
| PostgreSQL 17 (Docker) | Players, sessions, and match results |
| Google Sign-In | Login; verified on the server with `google-auth-library` |

## Requirements

- **Node.js 24 or newer** (the server runs `.ts` files directly and uses `--env-file`)
- **Docker Desktop** (for the database), running before you start
- A Google account to sign in.

## Setup

### 1. Clone

```
git clone https://github.com/Caelc2216/Front-End-final.git
cd Front-End-final
```

### 2. Start the database

From the repo root:

```
docker compose up -d
```

This starts Postgres on `localhost:5432` and, on the first run only, creates the tables from `db.sql`.

To reset the database completely (deletes all data): `docker compose down -v` then `docker compose up -d`.

### 3. Start the server

```
cd server
cp .env.example .env
npm install
npm run dev
```

(On Windows PowerShell, `copy .env.example .env` works too.)

You should see `Server running on port 3000` and `DB connected at ...`. If you see `client password must be a string`, the `.env` file is missing.

### 4. Start the frontend

In a **new terminal**, from the repo root:

```
cd AstroType
cp .env.example .env
npm install
npm run dev
```

Open the link Vite prints (http://localhost:5173).

## Environment variables

| File | Variable | Purpose |
|---|---|---|
| `server/.env` | `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | Database connection (defaults match `docker-compose.yml`) |
| `server/.env` | `GOOGLE_CLIENT_ID` | Server checks login tokens were issued for this app |
| `AstroType/.env` | `VITE_GOOGLE_CLIENT_ID` | Renders the Google sign-in button |
| `AstroType/.env` | `VITE_API_URL`, `VITE_WS_URL` | Optional; default to `http://localhost:3000` / `ws://localhost:3000` |

The database password in `docker-compose.yml` is a local-development default only. No real secrets are committed; real `.env` files are gitignored.

## Signing in

<!-- TODO: pick and describe ONE (or both):
  A) "The Google app is in testing mode. Send me the Google account you'd like to use
      and I'll add it as a test user." (Don't publish anyone's email here.)
  B) "You can play as a guest without signing in. Guest matches aren't saved."
      (Only if you finish guest mode.) -->

### How player profiles are identified and protected

<!-- The rubric explicitly asks for this. Explain in your own words, roughly: -->
1. The Google button gives the browser an ID token.
2. The server verifies that token with Google (signature, expiry, and that it was issued for this app's client ID). Unverified tokens are rejected with 401.
3. The server finds or creates the player by their Google account ID, creates a random session token, and stores it in the `sessions` table.
4. The browser stores the session token and sends it on every protected request (`Authorization: Bearer ...`). The server looks the token up to decide **who** is making the request; a client can never choose its own player ID.

<!-- TODO: once the WebSocket sends the session token instead of playerId, say so here.
     Also mention logout (and whether it deletes the session on the server). -->

## How to test

### Solo
1. On Home, pick a difficulty and click **Play**.
2. Type the word on a meteor to destroy it. Health drops when a meteor reaches the red line. The game ends at 0 health.

### Two-player match (the main feature)
You need two **different** players: use a normal window and a **private/incognito** window (separate logins).
1. Sign in on both windows (top-right).
2. Window A: **Private** → choose a difficulty → **Create Lobby**. Note the 6-letter code.
3. Window B: **Private** → enter the code → **Join Lobby**.
4. Window A: **Start Game**. Both windows count down 3 seconds, then show the same meteors at the same time.
5. Watch each window's HUD show the opponent's score and health live.
6. The match ends when time runs out (90 s), a player's health hits 0, or a player leaves. Both windows show the result.
7. Open **Leaderboard** to see the saved result.

Checking saved data directly (optional):
```
docker compose exec db psql -U astrotype -d astrotype
select * from astrotype.matches;
```

### Winner rules
- A player whose health reaches 0 loses immediately.
- A player who disconnects loses.
- When time runs out: higher score wins; if tied, higher health wins; otherwise it's a draw.

The **server** decides the winner and saves the result from its own match state, not from anything a client reports as the outcome.

## Feature summary

### Completed
<!-- TODO: trim/adjust to match what's actually done when you submit -->
- Google login with server-verified tokens and server-side sessions; sign out
- Rename your display name (protected `PATCH /api/players/me`)
- Solo mode with three difficulties (easy / medium / hard)
- Private rooms with 6-letter codes; host chooses difficulty and starts
- Synchronized start: server-generated meteor schedule shared by both players, server countdown
- Live opponent score and health
- Match end on time / health / disconnect, decided by the server
- Results screen
- Matches saved to PostgreSQL; leaderboard (most wins) loaded with TanStack Query
- Words fetched from an external API by the server, with a built-in fallback list

### Incomplete / known issues
<!-- TODO: be honest; graders reward this. Remove items as you fix them. Examples: -->
- Quick Play matchmaking queues are not implemented (private rooms only).
- No rematch button; players return to the menu after a match.
- If the server restarts, open pages lose their WebSocket connection; refresh the page.
- Damage is not reduced for partially typed words.

### Bonus features
<!-- TODO: list anything beyond the required features, or remove this section. -->

## Project structure

```
AstroType/   React frontend (Vite)
server/      Node HTTP + WebSocket server, Postgres access, Google auth
shared/      TypeScript types and settings used by BOTH client and server
db.sql       Database schema (run automatically by Docker on first start)
docker-compose.yml
```
