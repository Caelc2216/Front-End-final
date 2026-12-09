import { useTheme } from "../hooks/useTheme";
import { THEMES } from "../theme";

export function Background({ children, className }: { children: React.ReactNode, className?: string }) {
    const themeContext = useTheme()
    return (
        <div
            className={`min-h-screen w-full bg-cover bg-center ${className ?? ''}`}
            style={{ backgroundImage: `url(${THEMES[themeContext.theme].image})` }}>
            {children}
        </div>
    )
}

