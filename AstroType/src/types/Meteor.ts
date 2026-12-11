export type MeteorSize = 'small' | 'medium' | 'large'

let counter = 0
const SPEED: Record<MeteorSize, number> = { small: 12, medium: 9, large: 6 }

export function createMeteor(word: string): Meteor {
    const size: MeteorSize = word.length <= 4 ? 'small' : word.length <= 7 ? 'medium' : 'large'
    return {
        id: counter++ + '-' + Date.now(),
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