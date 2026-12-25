import * as THREE from 'three'

// The harbour's traffic. Illustrative, not live: kinds of boat that work this water, on paths checked
// against the shipped water mask (test/sydney.test.js), each on its own period so nothing repeats in step.
// Ferries and the water taxi run out and back along a route, slowing to turn at each end. Yachts sail
// slow closed circuits in open water.
const line = (...points) => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)))
export const FLEET = [
  // Circular Quay to Manly, round Bennelong Point: the Freshwater class, 70 m, double-ended.
  { kind: 'freshwater', half: 35, beam: 6.2, route: line([-345, 345], [-300, 120], [-237, -106], [-140, -240], [143, -330], [740, -470]), rate: 0.0078, phase: 1.46, wake: 1 },
  // Circular Quay to the Parramatta River, under the bridge.
  { kind: 'ferry', half: 13, beam: 4.6, route: line([-425, 330], [-385, 60], [-386, -160], [-440, -400], [-590, -530], [-900, -570], [-1290, -490]), rate: 0.0069, phase: 4.35, wake: 0.8 },
  { kind: 'taxi', half: 5, beam: 1.6, route: line([118, 92], [165, -50], [140, -165], [20, -205], [-82, -150]), rate: 0.0231, phase: 0.62, wake: 0.9 },
  { kind: 'yacht', half: 5.5, beam: 1.5, circuit: [330, -55, 104, 148], rate: -0.0083, phase: 2.55, wake: 0.16 },
  { kind: 'yacht', half: 5.5, beam: 1.5, circuit: [-30, -436, 108, 52], rate: 0.0112, phase: 0.9, wake: 0.16 },
  { kind: 'yacht', half: 5.5, beam: 1.5, circuit: [-800, -650, 120, 88], rate: 0.0091, phase: 5.2, wake: 0.16 },
]
// Per vessel: position (x, z), and its heading scaled by how hard it is moving (0 to 1), for the water.
export const wakes = FLEET.map(() => new THREE.Vector4(0, 0, 0, 1))
const P = new THREE.Vector3(), V = new THREE.Vector3()

// Where each vessel is at time t, into `out` (x, z, heading x, heading z). Headings keep their length at
// the turns: a double-ended ferry does not swing round, and the taxi waits before it leaves.
export const fleetAt = (t, out, headings) => sail(FLEET, t, out, headings)
export function sail(fleet, t, out, headings = []) {
  fleet.forEach((boat, i) => {
    const a = t * boat.rate + boat.phase
    let speed = 1, hx, hz
    if (boat.route) {
      boat.route.getPointAt(0.5 - 0.5 * Math.cos(a), P)
      boat.route.getTangentAt(0.5 - 0.5 * Math.cos(a), V)
      speed = Math.sin(a)
      ;[hx, hz] = [V.x, V.z]
    } else {
      const [x, z, rx, rz] = boat.circuit
      P.set(x + rx * Math.cos(a), 0, z + rz * Math.sin(a))
      const s = Math.sign(boat.rate)
      V.set(-rx * Math.sin(a) * s, 0, rz * Math.cos(a) * s).normalize()
      ;[hx, hz] = [V.x, V.z]
    }
    const way = boat.wake * speed
    out[i].set(P.x, P.z, hx * way, hz * way)
    // The bow points the way it goes, except on the double-ended ferries, whose ends are alike.
    const ahead = boat.kind === 'freshwater' || boat.kind === 'star' || speed >= 0 ? 1 : -1
    headings[i] = Math.atan2(hx * ahead, hz * ahead)
  })
  return headings
}
