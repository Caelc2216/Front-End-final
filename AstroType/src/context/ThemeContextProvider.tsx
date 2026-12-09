import { useState } from "react";
import { isThemeId, type ThemeId } from "../theme";
import { ThemeContext } from "./ThemeContext";


export function ThemeContextProvider({ children }: { children: React.ReactNode }) {
    const [theme, setThemeState] = useState<ThemeId>(() => {
        const storedTheme = localStorage.getItem('theme') as ThemeId | null;
        if (!isThemeId(storedTheme)) {
            localStorage.removeItem('theme');
            return 'space';
        }
        return storedTheme ?? 'space';
    });

    function setTheme(next: ThemeId) {
        localStorage.setItem('theme', next)
        setThemeState(next)
    }

    return (
        <ThemeContext.Provider value={{ theme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}