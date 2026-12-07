import { DIFFICULTY_SETTINGS, type Difficulty } from "../shared/difficulty.ts";
import type { ScheduledMeteor } from "../shared/messages.ts";

export function generateSchedule(
    words: readonly string[],
    difficulty: Difficulty,
    duration: number,
) : ScheduledMeteor[] {
    let scheduledMeteors: ScheduledMeteor[] = []
    let spawnAtMS: number = 1
    const FIRST_SPAWN_MS = 1000
    const spawnRate = DIFFICULTY_SETTINGS[difficulty].spawnRate
    for (spawnAtMS = FIRST_SPAWN_MS; spawnAtMS < duration * 1000; spawnAtMS += spawnRate) {
        const meteor: ScheduledMeteor = {
            id: crypto.randomUUID(),
            word: words[Math.floor(Math.random() * words.length)],
            x: Math.random() * 80 + 10,
            spawnAtMs: spawnAtMS
        }
        scheduledMeteors.push(meteor)
    }
    return scheduledMeteors
}