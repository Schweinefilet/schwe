// Coordinates match cities.js. Frame the photographs separately from the three studio slabs.
// Manhattan looks up the island, London follows the bend in the Thames, Paris faces the tower
// from across the river. Portrait London stays on the same bank as landscape so a tablet never
// interpolates through a side-on view between two opposite bearings.
export const FRAMES = {
  'new-york': {
    wide: { at: [-435, 155, -855], bearing: 37, elevation: 8.2, distance: 13900, fov: 7.8 },
    tall: { at: [25, 35, -50], bearing: 30, elevation: 13, distance: 15000, fov: 12.5 },
  },
  london: {
    wide: { at: [-300, 60, -250], bearing: 68, elevation: 7, distance: 9300, fov: 6.4 },
    tall: { at: [-675, 82, -210], bearing: 57, elevation: 12, distance: 9250, fov: 9.6 },
  },
  paris: {
    wide: { at: [-1470, 163, -145], bearing: 77, elevation: 6.1, distance: 9000, fov: 4.2 },
    tall: { at: [-1600, 135, -95], bearing: 78, elevation: 8.5, distance: 9000, fov: 6.2 },
  },
}

export function framing(id, aspect) {
  const { tall, wide } = FRAMES[id]
  const x = Math.max(0, Math.min(1, (aspect - 0.63) / 0.94))
  const t = x * x * (3 - 2 * x)
  const mix = (a, b) => a + (b - a) * t
  return {
    at: tall.at.map((a, i) => mix(a, wide.at[i])),
    bearing: mix(tall.bearing, wide.bearing),
    elevation: mix(tall.elevation, wide.elevation),
    distance: mix(tall.distance, wide.distance),
    fov: mix(tall.fov, wide.fov) * Math.min(1.17, Math.max(1, 0.46 / aspect)),
  }
}
