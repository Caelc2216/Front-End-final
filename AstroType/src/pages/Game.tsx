import { useQuery } from "@tanstack/react-query";
import GameBoard from "../components/GameBoard";
import { isDifficulty } from "../../../shared/difficulty";
import { useSearchParams } from "react-router";
import { API_URL } from "../api";

async function getWords(difficulty: string): Promise<string[]> {
    const response = await fetch(`${import.meta.env.VITE_API_URL ?? `${API_URL}/api/words?difficulty=${difficulty}`}`)
    if (!response.ok) {
        throw new Error(`Failed to fetch words: ${response.statusText}`)
    }
    return response.json()
}

export default function Game() {
    const [searchParams] = useSearchParams()
    const difficulty = searchParams.get('difficulty') ?? 'easy'
    const wordQuery = useQuery({ queryKey: ['words', difficulty], queryFn: () => getWords(difficulty), gcTime: 0, enabled: isDifficulty(difficulty) })
    const { data, isPending, isError } = wordQuery
    if (!isDifficulty(difficulty)) {
        return <p>Unknown difficulty "{difficulty}".</p>
    }


    return (
        <>
            {isPending && <p>Loading words...</p>}
            {isError && <p>Error loading words.</p>}
            {!isPending && !isError && <GameBoard mode="solo" words={data} difficulty={difficulty} />}
        </>
    )
}