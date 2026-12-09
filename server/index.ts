import { createServer} from "node:http";
import cors from "cors";
import { pool } from "./db.ts";
import {handleRequest} from "./http.ts";
import { setupGameSocket } from "./game.ts";

const PORT: number = 3000;
const corsMiddleware = cors()

const server = createServer((req, res) => {
    corsMiddleware(req, res, async () => {
        await handleRequest(req, res)
    })
})
setupGameSocket(server)

pool.query('select now()')
.then(result => console.log('DB connected at', result.rows[0].now))
.catch(err => console.error('DB connection failed:', err.message))

server.listen(PORT, () => console.log(`Server running on port ${PORT}`))