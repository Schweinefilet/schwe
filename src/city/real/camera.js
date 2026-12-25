// Coordinates match cities.js. Frame the photographs separately from the studio slabs.
// Manhattan looks up the island, London follows the bend in the Thames, Paris looks northeast
// with the Seine on the left. Portrait London stays on the same bank as landscape so a tablet never
// interpolates through a side-on view between two opposite bearings.
export const nearPlane = (id) => (id === 'new-york' ? 2000 : 35)

export const FRAMES = {
  'new-york': {
    wide: { at: [-435, 155, -855], bearing: 37, elevation: 8.2, distance: 13900, fov: 7.8 },
    tall: { at: [25, 35, -50], bearing: 30, elevation: 13, distance: 15000, fov: 12.5 },
  },
  sydney: {
    wide: { at: [-5, 44, 78], bearing: 279, elevation: 5.2, distance: 620, fov: 43.5 },
    tall: { at: [-10, 66, 50], bearing: 314, elevation: 10, distance: 800, fov: 57 },
    // The arch spans the width, so a squarer window than the wide view's opens the lens rather than cutting off
    // a pylon, and a squarer one than a phone's closes it rather than adding empty water.
    hold: 1.7,
  },
  london: {
    wide: { at: [-1295, 51, -642], bearing: 45, elevation: 4.9, distance: 1510, fov: 18.8 },
    tall: { at: [-1432, 49, -660], bearing: 39, elevation: 6.7, distance: 1480, fov: 21 },
  },
  paris: {
    wide: { at: [-1930, 135, -9], bearing: 55, elevation: 5.3, distance: 1350, fov: 22 },
    tall: { at: [-1885, 152, -77], bearing: 39, elevation: 5.8, distance: 1360, fov: 24.6 },
  },
  // From 190 m above the north side, 620 m out: the court and the Kaaba above the readout, the whole
  // clock tower to the crescent, and the ranges south of the valley showing over the hotels. Portrait comes
  // closer and turns south, so the Kaaba stays large under the tower and the ridge still shows on the left.
  mecca: {
    wide: { at: [-25, 178, -20], bearing: 168, elevation: 1, distance: 620, fov: 59 },
    tall: { at: [0, 140, -20], bearing: 177, elevation: 2, distance: 370, fov: 84 },
  },
  // From 300 m over the harbour off Tsim Sha Tsui, looking south: the Convention Centre at the left, Central in the middle,
  // the two towers of the IFC and the Peak at the right. Portrait turns to the right on the same spot and keeps the Bank of
  // China, the IFC and the Peak.
  'hong-kong': {
    wide: { at: [-91, 168, -643], bearing: 189, elevation: 4.2, distance: 1800, fov: 46 },
    tall: { at: [-597, 168, -483], bearing: 206, elevation: 4.2, distance: 1800, fov: 58 },
  },
  // From above the Sumida's west bank: the river leads past both bridges to the horizon, Asahi and Skytree
  // stand clear of each other. Portrait moves west and up, over the surveyed blocks of the near bank, until the
  // bridges and Asahi stack beneath the tower.
  tokyo: {
    wide: { at: [329, 143, 89], bearing: 57, elevation: 2.5, distance: 1800, fov: 31.5 },
    tall: { at: [424, 154, 93], bearing: 78, elevation: 4, distance: 1800, fov: 42 },
  },
}

export function framing(id, aspect) {
  const { tall, wide, hold = 0 } = FRAMES[id]
  const x = Math.max(0, Math.min(1, (aspect - 0.63) / 0.94))
  const t = x * x * (3 - 2 * x)
  const mix = (a, b) => a + (b - a) * t
  return {
    at: tall.at.map((a, i) => mix(a, wide.at[i])),
    bearing: mix(tall.bearing, wide.bearing),
    elevation: mix(tall.elevation, wide.elevation),
    distance: mix(tall.distance, wide.distance),
    fov: mix(tall.fov, wide.fov) * Math.min(1.17, Math.max(1, 0.46 / aspect)) * (hold ? mix(Math.min(1, 0.47 / aspect) ** 0.62, Math.max(1, hold / aspect) ** 0.9) : 1),
  }
}
