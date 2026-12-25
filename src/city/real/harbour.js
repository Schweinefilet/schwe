import * as THREE from 'three'
import { workshop } from './architecture.js'
import { FLEET, fleetAt, wakes } from './fleet.js'
import { bridgePoint, DECK } from './harbourBridge.js'

// The fleet's hulls and the bridge's cars (fleet.js says where they go).
const CREAM = 0xf0e6c8, GREEN = 0x0f4a38, OCHRE = 0xd79b2c, GLASS = 0x1d2a2e
const CABIN = [1.7, 1.16, 0.55], LAMP = [3.2, 2.6, 1.9]

// A hull from its half-width at stations along its length, with a deck: `rise` lifts the ends.
export function hull(stations, depth) {
  const right = stations.map(([z, w]) => new THREE.Vector2(w, -z))
  const left = [...stations].reverse().map(([z, w]) => new THREE.Vector2(-w, -z))
  return new THREE.ExtrudeGeometry(new THREE.Shape([...right, ...left]), { depth, bevelEnabled: false }).rotateX(-Math.PI / 2)
}

const BUILD = {
  freshwater({ box, solid, beam }) {
    solid(hull([[-35, 0.4], [-31, 3.2], [-24, 5.4], [-12, 6.4], [12, 6.4], [24, 5.4], [31, 3.2], [35, 0.4]], 3.4), GREEN)
    solid(hull([[-33.5, 0.4], [-29, 3.4], [-22, 5.6], [22, 5.6], [29, 3.4], [33.5, 0.4]], 3.7), CREAM)
    box(0, 5, 0, 12, 2.7, 46, CREAM)
    box(0, 7.8, 0, 11, 2.6, 40, CREAM)
    box(0, 9.3, 0, 12, 0.25, 50, CREAM)
    for (const side of [-1, 1]) {
      box(side * 6.02, 5.1, 0, 0.1, 1.2, 43, GLASS, 0, CABIN)
      box(side * 5.52, 7.95, 0, 0.1, 1.2, 37, GLASS, 0, CABIN)
      for (let k = -10; k <= 10; k++) box(side * 5.8, 6.5, k * 2.05, 0.55, 5.4, 0.3, CREAM)
      // A wheelhouse at each end, and an ochre funnel behind it.
      box(0, 10.6, side * 17, 5.4, 2.5, 4.2, CREAM)
      box(0, 10.9, side * 19.2, 4.8, 1.1, 0.2, GLASS, 0, [0.5, 0.36, 0.2])
      box(0, 12.2, side * 9, 2.5, 4.6, 3.6, OCHRE, 0, null, 'drum')
      box(0, 14.7, side * 9, 2.6, 0.7, 3.7, GREEN, 0, null, 'drum')
      beam([0, 11.8, side * 17], [0, 18, side * 17], 0.22, CREAM)
      box(0, 18, side * 17, 0.4, 0.4, 0.4, CREAM, 0, LAMP)
    }
  },
  ferry({ box, solid, beam }) {
    for (const side of [-1, 1]) solid(hull([[-13, 0.9], [8, 0.9], [12.5, 0.2]], 1.9).translate(side * 3.6, 0, 0), GREEN)
    box(0, 2.1, -0.5, 9, 0.6, 24, GREEN)
    box(0, 3.5, -1, 8.6, 2.3, 20, CREAM)
    box(0, 5.8, -3, 7.8, 0.25, 17, CREAM)
    for (const side of [-1, 1]) box(side * 4.32, 3.6, -1, 0.1, 1.1, 18, GLASS, 0, CABIN)
    box(0, 6, 6.2, 5.6, 2.2, 3.4, OCHRE)
    box(0, 6.3, 7.95, 5, 0.95, 0.1, GLASS, 0, [0.4, 0.3, 0.2])
    beam([0, 7, 5], [0, 10.5, 5], 0.16, CREAM)
    box(0, 10.5, 5, 0.35, 0.35, 0.35, CREAM, 0, LAMP)
  },
  taxi({ box, solid }) {
    solid(hull([[-5, 1.5], [2, 1.5], [5, 0.1]], 1.2), OCHRE)
    box(0, 1.8, -0.8, 2.5, 1.2, 5, GLASS, 0, [0.9, 0.62, 0.3])
    box(0, 2.5, -0.9, 2.7, 0.18, 5.4, OCHRE)
    box(0, 2.9, -2, 0.25, 0.4, 0.25, CREAM, 0, LAMP)
  },
  yacht({ solid, beam, box }) {
    solid(hull([[-5.5, 1.2], [-2, 1.65], [2, 1.35], [5.5, 0.05]], 1.15), 0xf6f3ec)
    box(0, 1.35, -0.8, 1.5, 0.5, 3.2, 0xe9e4d8, 0, [0.35, 0.24, 0.12])
    beam([0, 1, 0.8], [0, 16, 0.8], 0.14, 0xd8d6cf)
    box(0, 16.1, 0.8, 0.22, 0.22, 0.22, 0xffffff, 0, [1.7, 1.6, 1.4])
    // Main and jib, bellied to leeward, with the few centimetres of mast and stay between them.
    const pos = [], index = []
    const sail = (tack, head, clew, belly) => {
      const first = pos.length / 3, N = 6
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        const f = i / N, u = (j / N) * (1 - f)
        const p = [0, 1, 2].map((k) => tack[k] * (1 - f - u) + head[k] * f + clew[k] * u)
        p[0] += belly * 4 * u * (1 - f - u)
        pos.push(...p)
        if (i && j) {
          const d = first + i * (N + 1) + j
          index.push(d - N - 2, d - 1, d, d - N - 2, d, d - N - 1)
        }
      }
    }
    sail([0, 2.2, 0.6], [0, 15.7, 0.7], [0.9, 2.3, -4.6], 0.9)
    sail([0, 1.4, 5.1], [0, 13.4, 1], [0.8, 1.9, 0.1], 0.8)
    const canvas = new THREE.BufferGeometry()
    canvas.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    canvas.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    canvas.setIndex(index)
    canvas.computeVertexNormals()
    canvas.userData.surface = 'canvas'
    solid(canvas, 0xfbf8f0, [0.05, 0.047, 0.04])
  },
}

// Each vessel is a few meshes moved together; both directions of traffic are one batch. None of them casts
// into the static shadow map.
export function harbourLife(group) {
  const craft = FLEET.map((boat) => {
    const kit = workshop()
    BUILD[boat.kind](kit)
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
  const traffic = workshop()
  const count = 52
  for (let i = 0; i < count; i++) {
    traffic.box(0, 0, 0, 1, 1, 1, [0xe2e0d8, 0x8b9196, 0x24282c, 0xc9ccca, 0x6e2a22][i % 5])
    traffic.box(0, 0, 0, 1, 1, 1, 0xe0dcc1, 0, [3.4, 2.9, 2.5])
    traffic.box(0, 0, 0, 1, 1, 1, 0x9b3027, 0, [1.9, 0.06, 0.02])
  }
  traffic.build(group)
  const cars = group.children.at(-1)
  cars.castShadow = cars.frustumCulled = false
  cars.material.userData.moves = true
  cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  const pose = new THREE.Object3D()
  pose.rotation.y = -Math.atan2(261.5, 499)
  const headings = []
  return (t) => {
    fleetAt(t, wakes, headings)
    craft.forEach((meshes, i) => {
      const yacht = FLEET[i].kind === 'yacht'
      for (const mesh of meshes) {
        mesh.position.set(wakes[i].x, yacht ? 0.05 * Math.sin(t * 0.9 + i) : 0, wakes[i].y)
        mesh.rotation.set(0, headings[i], yacht ? -0.13 + 0.025 * Math.sin(t * 0.7 + i * 2) : 0, 'YXZ')
      }
    })
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1
      const s = side * ((i * 131.7 + (12 + i % 3) * t) % 554 - 277)
      const x = -side * (2 + 3.1 * (i % 3))
      for (let j = 0; j < 3; j++) {
        pose.position.set(...bridgePoint(s + (j === 1 ? 2.13 : j === 2 ? -2.13 : 0) * side, x, DECK + 0.82))
        pose.scale.set(1.85, j ? 0.29 : 1.49, j ? 0.2 : 4.2)
        pose.updateMatrix()
        cars.setMatrixAt(i * 3 + j, pose.matrix)
      }
    }
    cars.instanceMatrix.needsUpdate = true
  }
}
