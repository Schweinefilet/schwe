// Sydney's half-metre samples on a 12.5 m grid, north first. Blend the last
// strip into the flat context. Use the same heights for roofs, trees and ground.
export const NX = 336, NZ = 400
export function terrain(grid) {
  const sample = (i,j) => grid[j*(NX+1)+i]*0.5*Math.min(1,i/16,j/16,(NX-i)/16,(NZ-j)/16)
  return (x,z) => {
    const u = x/12.5 + NX/2, v = z/12.5 + NZ/2
    const i = Math.floor(u), j = Math.floor(v)
    if (i<0 || j<0 || i>=NX || j>=NZ) return 0
    const a = u-i, b = v-j
    return a+b<1 ? (1-a-b)*sample(i,j)+a*sample(i+1,j)+b*sample(i,j+1)
      : (a+b-1)*sample(i+1,j+1)+(1-b)*sample(i+1,j)+(1-a)*sample(i,j+1)
  }
}

// Heights on knots that stand wider apart with distance: fine through the model, wide at the far ridges. A ladder is the
// steps from the centre outwards, [spacing, up to], in metres; `unit` is what one count is worth.
const MECCA = [[30, 2400], [60, 6000], [120, 12000]]
const HARBOUR = [[50, 5000], [125, 12500], [500, 22500]]
export const GRADED = {
  mecca: { x: MECCA, z: MECCA, unit: 0.5, slab: [4800, 4800, 160, 160] },
  'hong-kong': { x: [[25, 2500], ...HARBOUR], z: [[25, 2400], ...HARBOUR], unit: 0.1, slab: [5000, 4800, 200, 192] },
}
// How many knots there are on one side of the centre, and where the k-th stands.
export const reach = (ladder) => ladder.reduce(([n, from], [step, to]) => [n + (to - from) / step, to], [0, 0])[0]
export function knot(ladder, k) {
  let left = Math.abs(k), from = 0
  for (const [step, to] of ladder) {
    const n = (to - from) / step
    if (left <= n) return Math.sign(k) * (from + left * step)
    left -= n
    from = to
  }
  return Math.sign(k) * from
}
function index(ladder, x) {
  const d = Math.abs(x)
  let n = 0, from = 0
  for (const [step, to] of ladder) {
    if (d <= to) return Math.sign(x) * (n + (d - from) / step)
    n += (to - from) / step
    from = to
  }
  return Math.sign(x) * Infinity
}
export function graded(grid, { x: across, z: down, unit }) {
  const NX2 = 2 * reach(across), NZ2 = 2 * reach(down), row = NX2 + 1
  return (x, z) => {
    const u = NX2 / 2 + index(across, x), v = NZ2 / 2 + index(down, z)
    if (u < 0 || v < 0 || u > NX2 || v > NZ2) return 0
    const i = Math.min(NX2 - 1, Math.floor(u)), j = Math.min(NZ2 - 1, Math.floor(v))
    const a = u - i, b = v - j, k = i + row * j
    return unit * (a + b < 1 ? grid[k] * (1 - a - b) + grid[k + 1] * a + grid[k + row] * b
      : grid[k + row + 1] * (a + b - 1) + grid[k + 1] * (1 - b) + grid[k + row] * (1 - a))
  }
}
// Mecca's half-metre signed heights span the model and the surrounding ridges, and Hong Kong's decimetres the island's
// and Kowloon's.
export const valley = (grid) => graded(grid, GRADED.mecca)
export const samples = (city) => (2 * reach(GRADED[city].x) + 1) * (2 * reach(GRADED[city].z) + 1)
