# AstroType

A competitive typing game. Meteors carrying words fall toward your base; type a word to destroy its meteor before it hits. Practice solo, or challenge a friend to a synchronized 1v1 match through a private room code. Matches are saved and ranked on a leaderboard. Solo practice isn't saved to the leaderboard, just multiplayer matches

![Single player AstroType game in progress](image.png)

## Technologies

| Area | Used for |
|---|---|
| React + TypeScript (Vite) | UI, components, hooks, shared types with the server |
| Tailwind CSS v4 | All styling |
| React Router | Pages: Home, Solo practice, Private lobby, Match, Leaderboard, Profile (only when signed into a Google account) |
| TanStack Query | `useQuery` for words, leaderboard, and match history; `useMutation` for login, logout, and renaming |
| React Context | Shared WebSocket connection (`SocketProvider`), signed-in session (`PlayerProvider`), and theme (`ThemeContextProvider`) |
| WebSockets (`ws`) | Rooms, synchronized match start/end, live opponent score and health |
| Node.js 24 (no framework) | HTTP API + WebSocket server, run directly from TypeScript |
| PostgreSQL 17 (Docker) | Players, sessions, and match results |
| Google Sign-In | Login; verified on the server with `google-auth-library` |

## Requirements

- **Node.js 24 or newer** (the server runs `.ts` files directly and uses `--env-file`)
- **Docker Desktop** (for the database), running before you start
- A Google account approved as a test user, or your own OAuth client ID (see **Signing in**)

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

The Google OAuth app is in **testing mode**, so only approved Google accounts can sign in. Two options:

**Option 1: Use my client ID (easiest).** Send me the Google account you'd like to use and I'll add it as a test user. No other setup is needed; the `.env.example` files already contain the client ID.

**Option 2: Use your own Google client ID.**
1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, then go to **APIs & Services → Credentials → Create credentials → OAuth client ID**.
2. Application type: **Web application**. Under **Authorized JavaScript origins**, add `http://localhost:5173`.
3. If asked to configure the consent screen, choose **External** and add your own account under **Test users**.
4. Put the client ID in **both** `.env` files: `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `AstroType/.env`. Restart both.

**Without signing in:** guests can join a match using a room code, but only signed-in players can host, and guest results aren't saved to a profile.

> The frontend must run at `http://localhost:5173`: Google only allows sign-in from the origins listed on the client ID.

### How player profiles are identified and protected

1. You log in with Google and the browser gets an ID token
2. The server verifies the token to ensure it came from Google and was intended for this app.
3. The player is found via their Google ID, or a new player is created.
4. The server creates a random session token, stores it in the `sessions` table, and sends it to the browser
5. Any request that needs Authentication runs the request with `Authorization: Bearer ${session.token}`

The WebSocket sends the session token when creating or joining a room. The server then uses that token to get what player is associated with it at the end of a match this is saved into the database. You can only host a match if you are signed into a Google account but you can join a match without being signed in as a guest account. The profile page is protected and you can only view it if you are signed in. When a player signs out their session token is deleted from the database. 

## How to test

### Solo
1. On Home, pick a difficulty and click **Play**.
2. Type the word on a meteor to destroy it. Health drops when a meteor reaches the red line. The game ends at 0 health or when the 90-second timer runs out.

### Two-player match (the main feature)
You need two **different** players: use a normal window and a **private/incognito** window (separate logins).
1. Window A: sign in (top-right). Window B can sign in with a second Google account, or stay signed out and join as a guest.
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
- Persistent player profiles with Google login (server-verified tokens, server-side sessions)
- Start screen with difficulty selection; three difficulty levels (easy / medium / hard)
- Meteors fall toward the base with visible words; typing a word destroys its meteor
- Points for destroyed meteors (larger meteors are worth more)
- Meteors that reach the base cause damage
- Game ends when health reaches zero or the 90-second timer expires (solo and matches)
- Two players join the same match through a private 6-letter room code; host chooses difficulty and starts
- Match start (server countdown) and end are synchronized over WebSockets
- Both players see their own and their opponent's score live
- Winner is determined by the server; results screen shows the outcome, reason, and both scores
- Completed matches are saved to PostgreSQL; the backend calculates the saved result from its own match state
- Leaderboard (most wins) and match history loaded with TanStack Query
- Login and logout; logout deletes the session on the server
- Protected `/profile` route, backed by 401s on protected API routes
- Display-name form (protected `PATCH /api/players/me`) with validation on client and server and success/error feedback
- Responsive layout; loading, empty, and error states on every page that loads data

### Incomplete / known issues
- Quick Play matchmaking queues are not implemented (private rooms only).
- No rematch button; players return to the menu after a match.
- If the server restarts, open pages lose their WebSocket connection; refresh the page.
- Damage is not reduced for partially typed words.
- The game board is designed for desktop; on phones the on-screen keyboard can cover part of the play area.
- Gameplay relies on seeing falling words and is not playable with a screen reader. Menus, sign-in, lobby, leaderboard, and profile are.

### Bonus features
- Shared meteor schedule: the server generates one schedule per match and both players face the same meteors, so matches are fair
- Live opponent health in addition to score; a player who leaves mid-match loses and the result is still saved
- Profile page with personal match history and a win/loss/draw summary, shown from your own perspective
- Guest play: join a match without an account; only signed-in players can host and have results saved to a profile
- Background themes: chosen on the profile page, applied app-wide through a React Context, remembered in the browser
- Words fetched from an external API by the server every 10 minutes, with a built-in fallback list

## Project structure

```
AstroType/   React frontend (Vite)
server/      Node HTTP + WebSocket server, Postgres access, Google auth
shared/      TypeScript types and settings used by BOTH client and server
db.sql       Database schema (run automatically by Docker on first start)
docker-compose.yml
```
