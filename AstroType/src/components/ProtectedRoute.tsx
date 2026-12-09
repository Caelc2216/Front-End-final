import { Navigate } from "react-router"
import { usePlayer } from "../hooks/usePlayer"

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { session } = usePlayer()

    if (!session) {
        return <Navigate to="/" replace />
    }

    return <>{children}</>
}