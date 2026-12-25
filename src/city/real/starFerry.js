import * as THREE from 'three'
import { sail } from './fleet.js'

// Victoria Harbour's traffic. Illustrative, not live: kinds of boat that work this water, on paths checked against the
// shipped water mask (test/hong-kong.test.js). Every period goes into forty-one minutes a whole number of times (`laps`), so
// the timetable is finite and known to keep them clear of one another.
// The Star Ferries run between their piers at Tsim Sha Tsui, Central and Wan Chai and turn round by going the other way. The
// rest cross the whole harbour and turn outside the picture; the one junk sails a slow circuit in mid-channel.
const ROUND = 2464
const line = (...points) => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)))
export const FERRIES = [
  { kind: 'star', half: 17, beam: 4.4, route: line([232, -552], [130, -480], [-90, -290], [-280, -70], [-385, 44]), laps: 4, phase: 4.44, wake: 0.8 },
  { kind: 'star', half: 17, beam: 4.4, route: line([266, -518], [200, -420], [40, -180], [-150, 10], [-292, 96]), laps: 4, phase: 2.255, wake: 0.8 },
  { kind: 'star', half: 17, beam: 4.4, route: line([345, -522], [420, -440], [700, -60], [960, 240], [1062, 400]), laps: 4, phase: 5.961, wake: 0.8 },
  { kind: 'cat', half: 17, beam: 5.4, route: line([1700, -60], [900, -130], [200, -190], [-420, -270], [-1300, -460], [-1880, -580]), laps: 2, phase: 0.934, wake: 1 },
  { kind: 'lighter', half: 26, beam: 8.6, route: line([-1850, -840], [-1100, -640], [-300, -430], [500, -340], [1300, -260], [1850, -230]), laps: 1, phase: 1.686, wake: 0.34 },
  { kind: 'launch', half: 7, beam: 2.1, route: line([-1750, -430], [-900, -230], [-330, -60], [60, 180], [320, 340], [640, 250], [1000, 90], [1800, 20]), laps: 3, phase: 4.157, wake: 1 },
  { kind: 'junk', half: 13, beam: 3.5, circuit: [350, 40, 150, 64], laps: 2, phase: 3.556, wake: 0.24 },
].map((boat) => ({ ...boat, rate: (boat.laps * 2 * Math.PI) / ROUND }))
// Tied up between the Central piers: x, z and heading. They lie still.
export const BERTHED = [
  { kind: 'cat', at: [-673, 8], turn: 0.24 },
  { kind: 'cat', at: [-580, 40], turn: 0.24 },
  { kind: 'cat', at: [-768, -22], turn: 0.24 },
  { kind: 'star', at: [-399, 118], turn: 0.38 },
]
export const wakes = FERRIES.map(() => new THREE.Vector4(0, 0, 0, 1))
export const ferriesAt = (t, out = wakes, headings = []) => sail(FERRIES, t, out, headings)
