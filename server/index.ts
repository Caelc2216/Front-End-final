import { createServer } from "node:http";
import cors from "cors";
import {loadWords} from "./wordSource.ts";
import { WORDS } from "./words.ts";

const PORT: number = 3000;
const corsMiddleware = cors()
let words = WORDS;
loadWords().then(w => {words = w})
setInterval(() => {
    loadWords().then(w => {words = w})
}, 10 * 60 * 1000) // Refresh 10 minutes
const server = createServer((req, res) => {
    corsMiddleware(req, res, () => {
        const url = new URL(req.url ?? '/', `http://${req.headers.host}`)
        if (url.pathname === '/api/words' && req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(words));
            return;
        }
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({"error": "Not Found"}));
    });
});
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));