// Replace complete parent families, including the minarets' tiny mapped parts.
const replaced = new Set([
  '4442acc1-ab31-461e-9670-0599c3a616f5', // Kaaba
  'cefb7802-e836-4efa-98bc-d67992a27f1e', // Hijr
  '2ccb1fa3-c06e-4eb3-8e17-fca477c865b5', // Maqam
  '7b53d903-bc98-4bd7-8b86-1b05b34400c2', // mosque
  '7a1df59f-e0c8-4e12-a6d9-3326e8f92c9f', // Abraj Al Bait
  '0248507c-4ced-4192-a7d5-aeb2edaef723',
  '0b7b77bc-35d0-4f6c-b377-bab440539862',
  'b2d3d59c-3f0e-4017-9661-415ce3b96cb7',
  'cf798edc-e53a-4b20-94d5-80a69d29e144', // gallery annexes
])
export const keepBuilding = (b) => !replaced.has(b.building_id ?? b.id)

// Remove just the underground intervals, measured along the segment.
export function surfaceRoad(line, flags = []) {
  const tunnels = flags.filter((f) => f.values.includes('is_tunnel')).map((f) => f.between ?? [0, 1])
  if (!tunnels.length) return [line]
  const lengths = line.slice(1).map(([x, z], i) => Math.hypot(x - line[i][0], z - line[i][1]))
  const total = lengths.reduce((a, b) => a + b, 0)
  let distance = 0
  const paths = []
  for (const [i, length] of lengths.entries()) {
    let ranges = [[distance, distance + length]]
    for (const [start, end] of tunnels) {
      ranges = ranges
        .flatMap(([a, b]) => [
          [a, Math.min(b, start * total)],
          [Math.max(a, end * total), b],
        ])
        .filter(([a, b]) => b > a)
    }
    const at = (d) => line[i].map((x, j) => x + ((line[i + 1][j] - x) * (d - distance)) / length)
    for (const [a, b] of ranges) paths.push([at(a), at(b)])
    distance += length
  }
  return paths
}
