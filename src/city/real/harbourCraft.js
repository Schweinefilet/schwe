import * as THREE from 'three'
import { workshop } from './architecture.js'
import { BERTHED, FERRIES, ferriesAt, wakes } from './starFerry.js'
import { hull } from './harbour.js'

// The hulls of Victoria Harbour's traffic, from photographs (docs/hong-kong/reference.md). starFerry.js says where they go.
// No name, flag or advertisement is drawn on any of them.
const WHITE = 0xe9e8e0, GREEN = 0x123c2c, DARK = 0x16201f, GLASS = 0x1b262a, STEEL = 0x8c9094
const DECK = [1.9, 1.36, 0.72], TUBE = [1.5, 1.55, 1.4], LAMP = [3.2, 2.7, 2.0]

const BUILD = {
  // Double-ended, two decks: green to the upper sill, white above, a wheelhouse at each end and one funnel between them.
  star({ box, solid, beam }) {
    solid(hull([[-17, 0.5], [-14.5, 2.6], [-10, 4], [10, 4], [14.5, 2.6], [17, 0.5]], 2.3), DARK)
    solid(hull([[-16.4, 0.5], [-13.6, 2.9], [-9.4, 4.25], [9.4, 4.25], [13.6, 2.9], [16.4, 0.5]], 0.5).translate(0, 2, 0), GREEN)
    box(0, 3.2, 0, 7.9, 1.2, 27, GREEN)
    box(0, 4.35, 0, 7.2, 1.2, 26, GLASS, 0, DECK)
    box(0, 5.4, 0, 8.7, 1, 30, GREEN)
    box(0, 6.05, 0, 8.7, 0.4, 30, WHITE)
    box(0, 6.95, 0, 7.6, 1.5, 24, GLASS, 0, DECK)
    box(0, 7.95, 0, 9, 0.5, 28.5, WHITE)
    for (const side of [-1, 1]) {
      for (let k = -6; k <= 6; k++) {
        box(side * 4.2, 6.95, k * 2, 0.26, 1.7, 0.34, WHITE)
        box(side * 3.85, 4.35, k * 2.1, 0.24, 1.3, 0.36, GREEN)
      }
      box(0, 9, side * 10.4, 3.4, 1.9, 2.8, WHITE)
      box(0, 9.25, side * 11.85, 3, 0.8, 0.12, GLASS, 0, [0.4, 0.32, 0.2])
      beam([0, 9.6, side * 8.6], [0, 13.4, side * 8.6], 0.2, WHITE)
      box(0, 13.4, side * 8.6, 0.36, 0.36, 0.36, WHITE, 0, LAMP)
    }
    box(0, 9.9, 0, 1.9, 3.6, 2.8, WHITE, 0, null, 'drum')
    box(0, 11.5, 0, 2, 0.6, 2.9, DARK, 0, null, 'drum')
  },
  // A fast catamaran of the outlying-islands service.
  cat({ box, solid, beam }) {
    for (const side of [-1, 1]) solid(hull([[-17, 1.1], [9, 1.1], [17, 0.15]], 2.5).translate(side * 4, 0, 0), 0x39505e)
    box(0, 2.7, -1.6, 10.2, 0.8, 30, WHITE)
    box(0, 4.2, -2, 9.8, 2.4, 27, WHITE)
    box(0, 4.45, -2, 9.95, 1, 25, GLASS, 0, TUBE)
    box(0, 6.4, -4.4, 8.6, 2, 19, WHITE)
    box(0, 6.6, -4.4, 8.75, 0.9, 17.4, GLASS, 0, TUBE)
    box(0, 4.4, 11.6, 8.4, 0.95, 0.3, GLASS, 0, [0.7, 0.7, 0.62])
    box(0, 8.3, 1.6, 5, 1.9, 4.6, WHITE)
    box(0, 8.55, 3.95, 4.7, 0.8, 0.1, GLASS, 0, [0.22, 0.25, 0.24])
    beam([0, 9, -0.6], [0, 12.6, -1.4], 0.22, WHITE)
    box(0, 12.7, -1.4, 0.34, 0.34, 0.34, WHITE, 0, LAMP)
  },
  // A derrick lighter: a flat barge with its boom lowered, cargo on deck and a house aft.
  lighter({ box, solid, beam }) {
    solid(hull([[-26, 7], [-23, 8.4], [21, 8.4], [26, 6.4]], 2.7), 0x3a2620)
    box(0, 2.9, 0, 16.4, 0.5, 48, 0x5b5148)
    ;[[0x7b3a2c, -3.6, 9], [0x37566a, 3.6, 9], [0x8a7a58, -3.6, 2.6], [0x6a6f70, 3.6, 2.6], [0x7b3a2c, 3.6, -4]].forEach(([c, x, z]) => box(x, 4.5, z, 6.1, 2.6, 5.9, c))
    box(0, 5.6, -19.5, 10.5, 5, 7.6, WHITE)
    box(0, 6.4, -15.6, 9.6, 1, 0.14, GLASS, 0, [1.3, 1.1, 0.7])
    for (const side of [-1, 1]) beam([side * 4.6, 3, -11], [0, 19, -12.4], 0.6, 0xa8842f)
    beam([0, 4.2, -10.4], [0, 15.6, 22], 0.9, 0xa8842f)
    beam([0, 19, -12.4], [0, 15.6, 22], 0.16, STEEL)
    beam([0, 15.4, 21.6], [0, 5.8, 21.6], 0.14, STEEL)
    box(0, 19.3, -12.4, 0.5, 0.5, 0.5, WHITE, 0, LAMP)
    box(0, 9.2, -16, 0.7, 0.4, 0.4, WHITE, 0, [4, 3.6, 2.8])
  },
  launch({ box, solid, beam }) {
    solid(hull([[-7, 2], [2, 2.1], [7, 0.1]], 1.5), 0x23313a)
    box(0, 1.9, -1, 3.3, 0.9, 9, WHITE)
    box(0, 2.9, -0.6, 2.9, 1.5, 4.6, WHITE)
    box(0, 3.1, 0.2, 2.98, 0.75, 3.4, GLASS, 0, [0.9, 0.75, 0.45])
    beam([0, 3.6, -1.6], [0, 6, -1.9], 0.14, WHITE)
    box(0, 6.05, -1.9, 0.26, 0.26, 0.26, WHITE, 0, LAMP)
  },
  // The one junk: a dark teak hull, high aft, under three battened red sails.
  junk({ box, solid, beam }) {
    solid(hull([[-13, 2.7], [-6, 3.4], [4, 3.2], [13, 0.6]], 2.2), 0x33211a)
    solid(hull([[-13.6, 3], [-8, 3.6], [-5, 3.5]], 2.6).translate(0, 2, 0), 0x3d271d)
    solid(hull([[8.6, 1.9], [13.6, 0.9]], 1.2).translate(0, 2, 0), 0x3d271d)
    box(0, 2.9, 0, 5.4, 1.3, 9, 0x4a2f22, 0, [0.5, 0.3, 0.13])
    const sailcloth = (z, foot, peak, chord, y) => {
      // A quadrilateral with a rounded leech, bellied a little to leeward: rows of cloth between battens.
      const N = 7, M = 6, pos = [], index = []
      for (let i = 0; i <= N; i++) {
        const v = i / N, wide = chord * (0.86 + 0.42 * v - 0.62 * v * v * v)
        for (let j = 0; j <= M; j++) {
          const u = j / M
          pos.push(0.62 * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(v * N * Math.PI * 0.5))), y + foot + (peak - foot) * (v + 0.1 * (u - 0.4) * v), z + wide * (0.32 - u))
          if (i && j) {
            const d = i * (M + 1) + j
            index.push(d - M - 2, d - 1, d, d - M - 2, d, d - M - 1)
          }
        }
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
      g.setIndex(index)
      g.computeVertexNormals()
      g.userData.surface = 'canvas'
      solid(g, 0x8e2a1c, [0.2, 0.042, 0.018])
      beam([0, 2, z], [0, y + peak + 0.6, z], 0.26, 0x4a2f22)
    }
    sailcloth(0.8, 1.6, 17, 10.4, 2.4)
    sailcloth(8.2, 1.4, 11.4, 6.4, 2.6)
    sailcloth(-9, 2.4, 11, 5.8, 3.4)
    box(0, 19.9, 0.8, 0.3, 0.3, 0.3, 0xffffff, 0, [1.8, 1.6, 1.2])
  },
}

// Each vessel is a few meshes moved together. None of them casts into the static shadow map.
export function ferryLife(group) {
  const craft = (kinds) => kinds.map((kind) => {
    const kit = workshop()
    BUILD[kind](kit)
    const start = group.children.length
    kit.build(group)
    const meshes = group.children.slice(start)
    for (const mesh of meshes) {
      mesh.castShadow = false
      mesh.frustumCulled = false
      mesh.material.userData.moves = true
    }
    return meshes
  })
  const moving = craft(FERRIES.map(({ kind }) => kind))
  craft(BERTHED.map(({ kind }) => kind)).forEach((meshes, i) => {
    const { at: [x, z], turn } = BERTHED[i]
    for (const mesh of meshes) {
      mesh.position.set(x, 0, z)
      mesh.rotation.y = turn
    }
  })
  const headings = []
  return (t) => {
    ferriesAt(t, wakes, headings)
    moving.forEach((meshes, i) => {
      const junk = FERRIES[i].kind === 'junk'
      for (const mesh of meshes) {
        mesh.position.set(wakes[i].x, 0, wakes[i].y)
        mesh.rotation.set(0, headings[i], junk ? -0.07 + 0.02 * Math.sin(t * 0.6) : 0, 'YXZ')
      }
    })
  }
}
