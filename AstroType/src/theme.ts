import spaceBg from './assets/space.jpg'
import pinkSpaceBg from './assets/pink-space.jpg'
import galaxySpaceBg from './assets/galaxy.jpg'
import earthSpaceBg from './assets/earth.jpg'

export const THEMES = {
    space: { label: 'Deep Space', image: spaceBg },
    pink: { label: 'Nebula', image: pinkSpaceBg },
    galaxy: { label: 'Galaxy', image: galaxySpaceBg },
    earth: { label: 'Earth', image: earthSpaceBg }
} as const

export function isThemeId(value: string | null): value is ThemeId {
    return value !== null && Object.hasOwn(THEMES, value)
}

export type ThemeId = keyof typeof THEMES   // 'space' | 'pink' | 'galaxy' | 'earth'