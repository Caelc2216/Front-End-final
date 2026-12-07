import { type Difficulty } from "../../../shared/messages.ts";

export const DIFFICULTY_SETTINGS: Record<Difficulty, { health: number; spawnRate: number }> = {
    easy: {
        health: 100,
        spawnRate: 2500 // Milliseconds between spawns
    },
    medium: {
        health: 80,
        spawnRate: 2000 // Milliseconds between spawns
    },
    hard: {
        health: 60,
        spawnRate: 1500 // Milliseconds between spawns
    }
}

export function isDifficulty(value: string) : value is Difficulty {
    return value === 'easy' || value === 'medium' || value === 'hard'
}
