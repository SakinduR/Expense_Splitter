// Largest remainder method: floor every share, then hand out the leftover
// cents one at a time to the shares with the largest fractional remainder.
// Ties go to the share with the smaller original index.
export function largestRemainderRound(totalCents: number, rawShares: number[]): number[] {
  const floors = rawShares.map((share) => Math.floor(share))
  const flooredSum = floors.reduce((sum, value) => sum + value, 0)
  const leftover = totalCents - flooredSum

  const order = rawShares
    .map((share, index) => ({ index, remainder: share - Math.floor(share) }))
    .sort((a, b) => {
      if (b.remainder !== a.remainder) return b.remainder - a.remainder
      return a.index - b.index
    })

  const result = [...floors]
  for (let i = 0; i < leftover; i++) {
    result[order[i].index] += 1
  }
  return result
}
