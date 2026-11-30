export type MeteorSize = 'small' | 'medium' | 'large'

export const SMALL_WORDS = [ // 3–4 letters
    'sun', 'moon', 'star', 'rock', 'dust', 'ice', 'fire', 'glow', 'beam', 'void',
    'nova', 'core', 'ring', 'orb', 'sky', 'ray', 'gas', 'heat', 'dark', 'cold',
    'fast', 'zoom', 'warp', 'ship', 'base', 'wave', 'fuel', 'mars', 'belt', 'haze',
    'dim', 'arc', 'zap', 'tide', 'flux',
]

export const MEDIUM_WORDS = [ // 5–7 letters
    'comet', 'orbit', 'rocket', 'planet', 'galaxy', 'meteor', 'crater', 'launch', 'signal', 'shield',
    'cosmic', 'lunar', 'solar', 'photon', 'plasma', 'quasar', 'pulsar', 'saturn', 'venus', 'jupiter',
    'nebula', 'gravity', 'eclipse', 'capsule', 'station', 'voyager', 'impact', 'debris', 'beacon', 'radar',
    'laser', 'alien', 'astral', 'zenith', 'helmet', 'engine', 'module', 'vortex', 'cosmos', 'horizon',
]

export const LARGE_WORDS = [ // 8+ letters
    'asteroid', 'starlight', 'telescope', 'spaceship', 'satellite', 'astronaut', 'supernova', 'blackhole', 'universe', 'atmosphere',
    'meteorite', 'trajectory', 'collision', 'explosion', 'constellation', 'interstellar', 'observatory', 'propulsion', 'spacewalk', 'starship',
    'wormhole', 'moonlight', 'celestial', 'countdown', 'magnetic',
]

export const WORDS = [...SMALL_WORDS, ...MEDIUM_WORDS, ...LARGE_WORDS]

const SPEED: Record<MeteorSize, number> = { small: 12, medium: 9, large: 6 }

export function createMeteor(word = WORDS[Math.floor(Math.random() * WORDS.length)]): Meteor {
    const size: MeteorSize = word.length <= 4 ? 'small' : word.length <= 7 ? 'medium' : 'large'
    return {
        id: crypto.randomUUID(),
        word,
        x: 10 + Math.random() * 80, // Random x position between 10% and 90%
        y: 0,
        speed: SPEED[size],
        size,
    }
}

export function matchLength(word: string, input: string): number {
  let i = 0
  while (i < input.length && i < word.length && word[i] === input[i]) i++
  return i
}

export type Meteor = {
    id: string,
    word: string,
    x: number,
    y: number,
    speed: number,
    size: MeteorSize,
}