import { WORDS } from "./words.ts";
import { loadWords } from "./wordSource.ts";

let words = WORDS;

loadWords().then(w => { words = w })
setInterval(() => {
    loadWords().then(w => { words = w })
}, 10 * 60 * 1000) // Refresh 10 minutes

export function getWords(): readonly string[] {
    return words
}