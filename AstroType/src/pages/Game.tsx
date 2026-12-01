import { useQuery } from "@tanstack/react-query";
import GameBoard from "../components/GameBoard";

async function getWords(): Promise<string[]> {
    const response = await fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}/api/words`)
    if (!response.ok) {
        throw new Error(`Failed to fetch words: ${response.statusText}`)
    }
    return response.json()
}

export default function Game() {
    const wordQuery = useQuery({queryKey: ['words'], queryFn: getWords, gcTime: 0})
    const {data, isPending, isError} = wordQuery


    return (
        <>
            {isPending && <p>Loading words...</p>}
            {isError && <p>Error loading words.</p>}
            {!isPending && !isError && <GameBoard words={data} />}
        </>
    )
}