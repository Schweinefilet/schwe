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
