import { WORDS } from "./words.ts";

function cleanWords(data: unknown, minLength: number, maxLength: number): readonly string[] {
    if (!Array.isArray(data)) {
        throw new Error('Expected an array of strings');
    }
    return data
        .filter((item): item is string => typeof item === 'string')
        .map((word) => word.trim().toLowerCase())
        .filter((word) => word.length >= minLength && word.length <= maxLength);
}

export async function loadWords(): Promise<readonly string[]> {
    try {
        const response = await fetch('https://random-word-api.herokuapp.com/word?number=300&lang=en', {signal: AbortSignal.timeout(10000)}); 
        if (!response.ok) {
            throw new Error(`Failed to fetch words: ${response.statusText}`);
        }
        const data = await response.json();
        const words_cleaned =  cleanWords(data, 3, 10);
        if (words_cleaned.length < 100) {
            throw new Error('Not enough words found');
        }
        console.log(`Loaded ${words_cleaned.length} words from API`);
        return words_cleaned;
    }
    catch (error) {
        console.error('Error loading words:', error);
        return WORDS;
    }
}