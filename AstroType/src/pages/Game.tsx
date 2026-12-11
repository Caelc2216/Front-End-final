import { useQuery } from "@tanstack/react-query";
import GameBoard from "../components/GameBoard";
import { isDifficulty } from "../../../shared/difficulty";
import { useNavigate, useSearchParams } from "react-router";
import { API_URL } from "../api";
import { Background } from "../components/Background";
import { Panel } from "../components/Panel";

const SOLO_SECONDS = 90

async function getWords(difficulty: string): Promise<string[]> {
    const response = await fetch(`${API_URL}/api/words?difficulty=${difficulty}`)
    if (!response.ok) {
        throw new Error(`Failed to fetch words: ${response.statusText}`)
    }
    return response.json()
}

export default function Game() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const difficulty = searchParams.get('difficulty') ?? 'easy'
    const wordQuery = useQuery({ queryKey: ['words', difficulty], queryFn: () => getWords(difficulty), gcTime: 0, enabled: isDifficulty(difficulty) })
    const { data, isPending, isError } = wordQuery

    if (!isDifficulty(difficulty) || isPending || isError) {
        return (
            <Background className="flex items-center justify-center px-4">
                <Panel className="flex w-full max-w-md flex-col items-center gap-4 text-center text-white">
                    {!isDifficulty(difficulty) && <p role="alert">Unknown difficulty "{difficulty}".</p>}
                    {isDifficulty(difficulty) && isPending && <p role="status">Loading words...</p>}
                    {isError && <p role="alert">Couldn't load words. Is the server running?</p>}
                    {(isError || !isDifficulty(difficulty)) && (
                        <button className="btn" onClick={() => navigate('/')}>Back to Home</button>
                    )}
                </Panel>
            </Background>
        )
    }

    return <GameBoard mode="solo" words={data} difficulty={difficulty} durationSec={SOLO_SECONDS} />
}
