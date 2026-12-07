import { useQuery } from "@tanstack/react-query";
import GameBoard from "../components/GameBoard";
import { isDifficulty } from "../../../shared/difficulty";
const difficulty = new URLSearchParams(window.location.search).get('difficulty') || 'easy'

async function getWords(): Promise<string[]> {
    const response = await fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}/api/words?difficulty=${difficulty}`)
    if (!response.ok) {
        throw new Error(`Failed to fetch words: ${response.statusText}`)
    }
    return response.json()
}

export default function Game() {
    const wordQuery = useQuery({queryKey: ['words', difficulty], queryFn: getWords, gcTime: 0})
    const {data, isPending, isError} = wordQuery
    if (!isDifficulty(difficulty)) {
        throw new Error(`Invalid difficulty: ${difficulty}`)
    }


    return (
        <>
            {isPending && <p>Loading words...</p>}
            {isError && <p>Error loading words.</p>}
            {!isPending && !isError && <GameBoard mode="solo" words={data} difficulty={difficulty} />}
        </>
    )
}