export const SMALL_WORDS: readonly string[] = [ // 3–4 letters
    'sun', 'moon', 'star', 'rock', 'dust', 'ice', 'fire', 'glow', 'beam', 'void',
    'nova', 'core', 'ring', 'orb', 'sky', 'ray', 'gas', 'heat', 'dark', 'cold',
    'fast', 'zoom', 'warp', 'ship', 'base', 'wave', 'fuel', 'mars', 'belt', 'haze',
    'dim', 'arc', 'zap', 'tide', 'flux',
]

export const MEDIUM_WORDS: readonly string[] = [ // 5–7 letters
    'comet', 'orbit', 'rocket', 'planet', 'galaxy', 'meteor', 'crater', 'launch', 'signal', 'shield',
    'cosmic', 'lunar', 'solar', 'photon', 'plasma', 'quasar', 'pulsar', 'saturn', 'venus', 'jupiter',
    'nebula', 'gravity', 'eclipse', 'capsule', 'station', 'voyager', 'impact', 'debris', 'beacon', 'radar',
    'laser', 'alien', 'astral', 'zenith', 'helmet', 'engine', 'module', 'vortex', 'cosmos', 'horizon',
]

export const LARGE_WORDS: readonly string[] = [ // 8+ letters
    'asteroid', 'starlight', 'telescope', 'spaceship', 'satellite', 'astronaut', 'supernova', 'blackhole', 'universe', 'atmosphere',
    'meteorite', 'trajectory', 'collision', 'explosion', 'constellation', 'interstellar', 'observatory', 'propulsion', 'spacewalk', 'starship',
    'wormhole', 'moonlight', 'celestial', 'countdown', 'magnetic',
]

export const WORDS: readonly string[] = [...SMALL_WORDS, ...MEDIUM_WORDS, ...LARGE_WORDS]