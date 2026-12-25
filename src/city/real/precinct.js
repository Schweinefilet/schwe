import * as THREE from 'three'
import { cityClock } from '../plaster.js'
import { workshop } from './architecture.js'
import { abraj, dial } from './abraj.js'
import { minarets } from './minarets.js'

export { minarets }

const { PI, cos, sin } = Math
const white = 0xeee7da,
  pale = 0xd2c4b2,
  gold = 0xe3b95f,
  umber = 0x705849
const wash = [0.46, 0.425, 0.38],
  edge = [0.65, 0.56, 0.4],
  lamp = [3.7, 3.15, 2.45]
const shadow = [0.05, 0.036, 0.022]
// Lamplight from the hall below, seen between the slats of a roof light. (Negative: `detail` in mecca.js.)
const LOUVRE = [-0.13, -0.1, -0.062]
const extrude = (shape, depth = 1) => new THREE.ExtrudeGeometry(shape, { bevelEnabled: false, depth, curveSegments: 6 })
// What of a piece's lamp is its own light, on the shared path (`detail` in mecca.js): the dial, and the hotels' windows.
const OWN = { dial: '#define KIT_OWN 1.\n', hotel: '#define KIT_OWN 1.\n' }
const custom = {
  key: 'mecca',
  shapes: {
    hotel: () => new THREE.BoxGeometry(),
    dial: () => new THREE.BoxGeometry(),
    cloth: () => new THREE.BoxGeometry(),
    arch: () => {
      const s = new THREE.Shape()
      s.moveTo(-0.5, -0.5)
      s.lineTo(-0.43, -0.5)
      s.bezierCurveTo(-0.43, -0.08, -0.3, 0.15, 0, 0.4)
      s.bezierCurveTo(0.3, 0.15, 0.43, -0.08, 0.43, -0.5)
      s.lineTo(0.5, -0.5)
      s.lineTo(0.5, 0.5)
      s.lineTo(-0.5, 0.5)
      return extrude(s).translate(0, 0, -0.5)
    },
    crescent: () => {
      const s = new THREE.Shape()
      s.moveTo(-0.34, 0.5)
      s.bezierCurveTo(-0.77, -0.84, 0.77, -0.84, 0.34, 0.5)
      s.bezierCurveTo(0.52, -0.43, -0.52, -0.43, -0.34, 0.5)
      return extrude(s).translate(0, 0, -0.5)
    },
    shaft: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    dome: () => new THREE.SphereGeometry(0.5, 12, 5, 0, PI * 2, 0, PI / 2),
  },
  shade(shader, shape, plaster, shared) {
    shader.uniforms.uHour = cityClock.mecca.uHour
    shader.vertexShader =
      'varying vec3 vUnit, vSite;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vUnit = position;
      vSite = (instanceMatrix*vec4(position,1.)).xyz;
    `,
      )
    // Windows and stone joints are filtered away as the tower recedes.
    const surface = /* glsl */ `
      ${shared ? '// The hall under a skylight, dark by day.\n      if(vLamp.r<0.) diffuseColor.rgb*=.3;' : ''}
      vec3 illumination=vLamp;
      vec3 faceN=inverseTransformDirection(normalize(vNormal),viewMatrix);
      float sideLight=.50+.32*abs(faceN.x)+.35*max(faceN.y,0.);
      float dapple=.85+.15*sin(vSite.x*.29)*sin(vSite.z*.38)*(1.-abs(faceN.y));
      illumination*=mix(sideLight*dapple,1.,smoothstep(.75,1.7,illumination.r));
      ${
        !plaster && shape === 'shaft'
          ? `
        float courses=fract(vSite.y*1.25);
        ${shared ? 'diffuseColor.rgb*=mix(.86+.14*smoothstep(.0,.18,courses),.987,smoothstep(.25,.7,fwidth(vSite.y*1.25)));' : 'diffuseColor.rgb*=.86+.14*smoothstep(.0,.18,courses);'}
      `
          : ''
      }
      ${
        shape === 'dial'
          ? `
        vec3 dialColor=clockFace(vUnit.xy*2.,illumination);
        diffuseColor.rgb=${plaster ? 'mix(vec3(.72),dialColor,.15)' : 'dialColor'};
      `
          : ''
      }
      ${
        shape === 'hotel'
          ? `
        vec2 q=vec2(dot(normalize(vec2(-faceN.z,faceN.x)+.0001),vSite.xz)/2.7,vSite.y/3.55);
        vec2 px=clamp(fwidth(q),vec2(.01),vec2(1.));
        vec2 opening=smoothstep(vec2(.12)-px*.5,vec2(.12)+px*.5,.5-abs(fract(q)-.5));
        float pane=opening.x*opening.y*(1.-abs(faceN.y));
        float room=fract(sin(dot(floor(q),vec2(7.73,48.39)))*4711.53);
        ${shared ? `
        // Fewer lit rooms than dark ones, fewer still late at night, some curtains drawn, and no two lamps alike.
        float share=(.03+.11*uLit)*(.4+1.2*fract(sin(floor(q.y/3.)*78.2+floor(vSite.x/40.)*3.1)*43758.5));
        float tone=fract(room*57.31);
        float occupied=mix(step(1.-share,room)*(.35+1.1*tone),share*.9,smoothstep(.48,1.2,max(px.x,px.y)));
        illumination=mix(vec3(.62,.36,.15),vec3(.62,.56,.47),step(.8,tone))*pane*occupied;` : `
        float occupied=mix(step(.67,room),.33,smoothstep(.48,1.2,max(px.x,px.y)));
        illumination+=vec3(.59,.36,.155)*pane*occupied;`}
        ${
          plaster
            ? ''
            : `
          diffuseColor.rgb=mix(diffuseColor.rgb*.38+vec3(.16,.126,.09),vec3(.028,.045,.052)*(.7+.4*room),pane);
          roughnessFactor=.68-.49*pane;
        `
        }
      `
          : ''
      }
      ${
        shape === 'cloth' && !plaster
          ? `
        ${shared ? '// Black silk, darker than any glass or shade in the picture.\n        diffuseColor.rgb*=.5;' : ''}
        diffuseColor.rgb*=.86+.18*sin(dot(vSite.xz,vec2(9.3,13.7))+.05*vSite.y);
        roughnessFactor=.91;
      `
          : ''
      }

      ${
        !plaster && shape.startsWith('solid')
          ? `
        vec2 uv=vSite.xz/3.;
        vec2 joint=smoothstep(vec2(.04),.04+max(fwidth(uv),vec2(.001)),abs(fract(uv)-.5));
        float cut=(1.-joint.x*joint.y)*(1.-smoothstep(.28,.8,length(fwidth(uv))));
        float block=fract(sin(dot(floor(uv),vec2(11.34,67.17)))*674.93);
        float paving=.96+.055*block-.105*cut;
        ${shared ? `
        // Years of dust and washing, and an expansion joint every fourth slab.
        paving*=.88+.17*(.6*cNoise(vSite.xz/41.)+.4*cNoise(vSite.xz/8.3));
        vec2 bay=vSite.xz/12.+.5, bw=fwidth(bay);
        vec2 seam=smoothstep(vec2(.012),vec2(.012)+max(bw,vec2(.001)),abs(fract(bay)-.5));
        paving*=1.-.16*(1.-seam.x*seam.y)*(1.-smoothstep(.1,.35,length(bw)))*max(faceN.y,0.);` : ''}
        diffuseColor.rgb*=paving;
        illumination*=paving;
      `
          : ''
      }
    `
    shader.fragmentShader =
      'varying vec3 vUnit, vSite; uniform float uHour;\n' +
      (shared ? 'uniform float uLit;\n#define KIT_LAMP illumination\n' + (OWN[shape] ?? '') : '') +
      (shape === 'dial' ? dial : '') +
      shader.fragmentShader
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + surface)
        .replace('#include <lights_physical_fragment>', shared && shape === 'cloth' ? '#include <lights_physical_fragment>\nmaterial.specularColor *= .2;' : '#include <lights_physical_fragment>')
        .replace('lamp + diffuseColor.rgb', 'illumination + diffuseColor.rgb')
        .replace('vec3(0.76,0.82,0.91)', plaster ? 'vec3(.76,.82,.91)' : 'vec3(1.52,1.55,1.63)')
        .replace('uDirect * 0.25', shape === 'cloth' ? 'uDirect * .025' : 'uDirect * .23')
  },
}

// The building's surveyed long axis runs south-east. In its local frame
// x points through the door wall and -z through the Hijr wall.
export const KAABA = [-1.8, -2.9, -0.58]
function kaaba({ box, finish }) {
  const [x, z, a] = KAABA
  const piece = (u, y, v, w, h, d, c, glow, shape, turn = 0) =>
    box(x + u * cos(a) - v * sin(a), y, z + u * sin(a) + v * cos(a), w, h, d, c, a + turn, glow, shape)
  piece(0, 0.25, 0, 10.8, 0.5, 12.65, white, wash)
  piece(0, 7.36, 0, 10.04, 13.9, 11.86, 0x1c1b20, [0.009, 0.009, 0.013], 'cloth')
  piece(0, 14.34, 0, 9.72, 0.08, 11.5, 0x706b67, shadow)
  for (const s of [-1, 1]) {
    piece(4.94 * s, 14.49, 0, 0.23, 0.42, 11.9, 0x19191b, shadow)
    piece(0, 14.49, 5.85 * s, 9.72, 0.42, 0.23, 0x19191b, shadow)
  }
  finish('paint', () => {
    for (const [y, h] of [
      [10.67, 0.08],
      [11.25, 0.89],
      [11.82, 0.07],
    ])
      piece(0, y, 0, 10.13, h, 11.95, gold, edge)
    piece(5.07, 3.68, 2.55, 0.12, 3.18, 1.71, gold, edge)
    piece(5.14, 3.68, 2.55, 0.04, 3, 0.045, umber, shadow)
    for (const s of [-1, 1]) {
      for (const y of [2.93, 4.43]) {
        piece(5.14, y, 2.55 + 0.42 * s, 0.06, 1.33, 0.68, 0xbc8c3c, wash)
        piece(5.18, y, 2.55 + 0.42 * s, 0.035, 1.22, 0.56, gold, edge)
      }
      piece(5.2, 3.73, 2.55 + 0.11 * s, 0.12, 0.27, 0.055, umber, wash)
    }
    piece(5.06, 7.38, 2.55, 0.12, 0.4, 3.4, gold, edge)
    for (const s of [-1, 1]) piece(5.09, 4.85, 2.55 + 1.5 * s, 0.12, 4.8, 0.2, gold, edge)
    piece(0, 14.45, -6.96, 0.31, 0.26, 2.25, gold, edge)
  })
  // Hijr, leaving the two passages open at the ends.
  for (let i = 0; i < 28; i++) {
    const t = ((i + 0.5) * PI) / 28
    piece(5.65 * cos(t), 0.615, -8.2 - 5.65 * sin(t), 0.67, 1.23, 1.27, white, wash, 'box', PI / 2 - t)
  }
  box(10.9, 0.19, -9.8, 1.47, 0.38, 1.47, white, 0, wash, 'shaft')
  box(10.9, 1.1, -9.8, 1.08, 1.6, 1.08, 0x725331, 0, shadow, 'shaft')
  for (const y of [0.43, 0.65, 1.79, 1.94]) box(10.9, y, -9.8, 1.23, 0.15, 1.23, gold, 0, edge, 'shaft')
  for (let i = 0; i < 8; i++)
    box(10.9 + 0.55 * cos((i * PI) / 4), 1.18, -9.8 + 0.55 * sin((i * PI) / 4), 0.077, 1.3, 0.077, gold, 0, edge)
  box(10.9, 2, -9.8, 1.22, 1, 1.22, gold, 0, edge, 'dome')
}

// East and south from the project origin. The lower arcade follows the
// historic inner polygon. The modern upper decks step back into the roof.
const inner = [
  [-81, 2],
  [-73, -42],
  [-10, -83],
  [36, -74],
  [47, -57],
  [57, 26],
  [43, 49],
  [4, 74],
  [-40, 65],
]
export const court = [
  [-98, 14],
  [-94, -25],
  [-83, -58],
  [-21, -99],
  [-5, -102],
  [40, -93],
  [56, -68],
  [66, 22],
  [54, 66],
  [1, 94],
  [-44, 85],
  [-57, 76],
]
const outer = [
  [-165, -74],
  [-129, -126],
  [-65, -167],
  [-4, -180],
  [87, -153],
  [110, 50],
  [99, 74],
  [114, 97],
  [38, 149],
  [-17, 164],
  [-63, 151],
  [-126, 192],
  [-178, 181],
  [-215, 151],
  [-243, 82],
  [-232, 30],
  [-172, -9],
]
const masa = [
  [55, -319],
  [121, -327],
  [136, -166],
  [156, 57],
  [151, 82],
  [125, 99],
  [114, 97],
  [99, 74],
  [110, 50],
  [87, -153],
]
const north = [
  [-355, -122],
  [-276, -262],
  [-185, -325],
  [-110, -360],
  [25, -375],
  [21, -201],
  [-51, -196],
  [-98, -177],
  [-159, -125],
  [-193, -59],
]
const points = (ring) => ring.map(([x, z]) => new THREE.Vector2(x, -z))
function floor(kit, ring, hole, base, top, c, glow, hall = false) {
  const s = new THREE.Shape(points(ring))
  if (hole) s.holes.push(new THREE.Path(points(hole)))
  const slab = extrude(s, top - base)
    .rotateX(-PI / 2)
    .translate(0, base, 0)
  slab.userData.hall = hall
  kit.solid(slab, c, glow)
}
function edges(ring, draw) {
  ring.forEach(([x, z], i) => {
    const [X, Z] = ring[(i + 1) % ring.length]
    const a = Math.atan2(Z - z, X - x)
    draw(Math.hypot(X - x, Z - z), a, (u, v = 0) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)])
  })
}
function arcades({ box }, ring, y, height, pitch, depth, lite, old = false) {
  edges(ring, (length, a, at) => {
    const n = Math.max(1, Math.round(length / pitch)),
      step = length / n
    const part = (u, v, h, w, b, d, c, g, shape) => {
      const [x, z] = at(u, v)
      box(x, y + h, z, w, b, d, c, a, g, shape)
    }
    for (let i = 0; i < n; i++) {
      const u = step * (i + 0.5)
      part(u, 0, height * 0.72, step, height * 0.45, depth, old ? 0xdfcdb5 : white, wash, 'arch')
      part(i * step, 0, height * 0.26, step * 0.143, height * 0.55, depth, white, wash)
      part(i * step, 0, height * 0.49, step * 0.226, 0.48, depth + 0.45, gold, edge)
      if (!lite || old) {
        part(u, 0, height * 0.72, step * 0.91, height * 0.43, depth + 0.15, old ? 0xc5a680 : pale, shadow, 'arch')
        part(i * step, 0, height * 0.29, step * 0.111, height * 0.34, depth + 0.19, white, edge)

        part(i * step, 0, 0.56, step * 0.19, 1.12, depth + 0.28, pale, wash)
        part(u, -depth * 0.56, height * 0.73, 0.49, 0.28, 0.49, white, lamp)
        if (old) {
          part(u, 0, height + 0.4, step * 0.86, step * 0.41, step * 0.86, 0xe2d7c9, edge, 'dome')
          part(u, 0, height + step * 0.208 + 0.68, 0.21, 0.63, 0.21, gold, edge, 'spire')
        }
      }
    }
    part(length / 2, 0, height - 0.12, length, 0.58, depth + 1.3, pale, wash)
    part(length / 2, 0, height + 0.25, length, 0.18, depth + 1.65, white, edge)
  })
}
// The drawing is 98 units to the crescent's tip. The older minarets are published at 89 m, the King
// Abdullah expansion's at 139 m (Arab News and Wikipedia's infobox; neither says where they measure to).
function minaret({ box }, x, z, h = 89) {
  const k = h / 98
  function part(y, d, t, c, l, shape = 'shaft') {
    box(x, y * k, z, d * k, t * k, d * k, c, PI / 8, l, shape)
  }
  part(17, 10, 35, pale, wash, 'box')
  part(50, 7.6, 34, white, wash)
  for (const [y, d] of [
    [33, 12],
    [50, 10.3],
    [66, 9.1],
    [79, 7.3],
    [86, 5.7],
  ]) {
    part(y + 1.9, d * 1.04, 0.42, 0x34796e, [0.035, 0.21, 0.145])
    for (const dy of [-1.9, -1.5]) part(y + dy, d * 0.94, 0.26, white, edge)
  }
  part(72, 5.4, 17, white, edge)
  part(83, 4, 7, pale, wash)
  for (const [y, d] of [
    [34, 12],
    [51, 10.6],
    [67, 9.2],
    [80, 7.4],
  ]) {
    part(y - 1.5, d * 0.88, 2.3, umber, shadow)
    part(y - 0.43, d, 1.5, white, edge)
    part(y + 0.71, d * 0.95, 0.89, pale, wash)
    part(y + 1.32, d, 0.31, gold, lamp)
  }
  for (const y of [39, 45, 57, 62, 73]) part(y, y === 73 ? 5.6 : 7.7, 0.48, umber, shadow)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    for (const [y, d, b] of [
      [42.4, 3.55, 8],
      [59, 3.55, 8],
      [73.7, 2.54, 7],
      [84, 1.86, 4],
    ])
      box(
        x + sin(a) * d * k,
        y * k,
        z + cos(a) * d * k,
        k * 0.98,
        b * k,
        0.18 * k,
        y === 84 ? 0x267a57 : 0xab957c,
        -a,
        y === 84 ? [0.06, 0.84, 0.39] : shadow,
      )
  }
  part(87, 5.5, 1.1, gold, edge)
  part(87.5, 5.4, 6.8, white, edge, 'dome')
  part(93, 1.25, 5.5, gold, edge, 'spire')
  box(x, 96.3 * k, z, 3.4 * k, 3.4 * k, 0.84 * k, gold, 0, edge, 'crescent')
  for (const [y, d] of [
    [34, 12],
    [51, 10.6],
    [67, 9.2],
    [80, 7.4],
  ]) {
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      box(x + sin(a) * d * k * 0.48, (y + 1) * k, z + cos(a) * d * k * 0.48, 0.35 * k, 1.7 * k, 0.38 * k, white, -a, wash)
    }
  }
}

// The mosque's halls, the hotels, the tower and the Kaaba as plain masses for the height field, which knows only the city's
// mesh. The galleries round the court stay open, and slender things are left to the shadow map.
export function massing(meshes) {
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler()
  const solids = [], halls = []
  for (const mesh of meshes) {
    if (mesh.geometry.userData.hall) halls.push(mesh.geometry)
    const shape = /^mecca(box|hotel|cloth|drum|dome)/.exec(mesh.material.customProgramCacheKey())?.[1]
    if (!shape) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      m.decompose(p, q, s)
      e.setFromQuaternion(q, 'YXZ')
      if (Math.min(s.x, s.z) < 9 || Math.abs(e.x) > 1e-3 || p.y + s.y / 2 < 6) continue
      solids.push({ x: p.x, z: p.z, w: s.x, d: s.z, a: -e.y, top: p.y + s.y / 2 })
    }
  }
  return { solids, halls }
}

export function precinct(group, lite, plaster = false) {
  const kit = workshop({ custom, plaster })
  const { box } = kit
  kaaba(kit)
  const recess = court.map(([x, z]) => [x * 1.124, z * 1.124])
  floor(kit, outer, recess, -1, 21, 0xc4b8a6, [0.13, 0.113, 0.093], true)
  floor(kit, outer, court, 20.9, 21.55, white, wash)
  floor(kit, recess, court, 10, 10.66, white, wash)
  floor(kit, court, inner, 8.6, 9.08, white, wash)
  arcades(kit, inner, 0, 8.7, 5.6, 1.32, lite, true)
  arcades(kit, court, 0, 10, 8.1, 1.95, lite)
  arcades(kit, court, 10.55, 10.5, 8.1, 1.95, lite)
  arcades(kit, outer, 0, 19.4, 10, 2.5, lite)
  for (const [ring, h] of [
    [masa, 30],
    [north, 36],
  ]) {
    floor(kit, ring, null, -3, h, pale, [0.15, 0.14, 0.12], true)
    floor(kit, ring, null, h, h + 0.7, white, wash)
    arcades(kit, ring, 0, h - 1, 13, 3, lite)
  }
  // Roof lights, stone parapets and rows of shallow roof domes.
  edges(court, (len, a, at) => {
    for (let j = 0; j < len; j += 14) {
      const [x, z] = at(j, -0.55)
      if (z < -75 && Math.abs(x + 11) < 11) continue
      box(x, 24, z, 0.19, 5, 0.19, umber, a, shadow)
      box(x, 26.5, z, 1.55, 0.65, 0.76, white, a, lamp)
    }
    for (const [y, t, d] of [
      [22, 0.93, 0.45],
      [22.6, 0.26, 0.7],
    ]) {
      const [x, z] = at(len / 2)
      box(x, y, z, len, t, d, white, a, edge)
    }
  })
  for (const [x, z, d, y] of [
    [-167, 75, 24, 21.5],
    [-147, 104, 24, 21.5],
    [-127, 133, 24, 21.5],
    [-124, -241, 46, 36.5],
    [90, -304, 33, 30.5],
    [125, 70, 25, 30.5],
  ]) {
    box(x, y + 2, z, d, 5, d, umber, 0, shadow, 'drum')
    for (const b of [0.6, 4.1]) box(x, y + b, z, d + 1, 0.82, d + 1, white, 0, edge, 'drum')
    for (let j = 0; j < 24; j++) {
      const a = (j * PI) / 12
      box(x + sin(a) * d * 0.497, y + 2, z + cos(a) * d * 0.497, 0.98, 4, 1.2, pale, -a, wash)
    }
    box(x, y + 4, z, d * 1.04, d * 0.8, d * 1.04, white, 0, edge, 'dome')
    box(x, y + 5 + d * 0.4, z, 1.3, 3, 1.3, gold, 0, edge, 'spire')
  }
  for (const [x, z, a] of [
    [-35, 152, 0.19],
    [-218, 135, 1],
    [30, -160, 0.2],
    [-160, -35, 1.76],
    [-207, -310, -0.58],
  ]) {
    // The body stops under the cap: sharing its top at 30 m made the two faces fight.
    box(x, 14, z, 28, 28, 17, 0xb89c79, a, wash)
    box(x, 29, z, 29, 2, 18, white, a, edge)
    for (const i of [-1, 0, 1]) {
      box(x + cos(a) * i * 8, 13, z + sin(a) * i * 8, 6.7, 24, 17.3, 0x524339, a, shadow)
      box(x + cos(a) * i * 8, 20, z + sin(a) * i * 8, 7.6, 11, 17.7, white, a, edge, 'arch')
    }
  }
  terraces(kit, lite, plaster)
  for (const args of minarets) minaret(kit, ...args)
  abraj(kit, lite)
  kit.build(group)
}

// Skylights over the newer halls, service curbs, perimeter cornices and
// screened vents. Roof details follow the plan, stopping short of the court.
function terraces({ box }, lite, plaster) {
  const rim = [0.34, 0.26, 0.18]
  for (const [ring, y] of [
    [outer, 21.55],
    [north, 36.7],
    [masa, 30.7],
  ]) {
    edges(ring, (length, a, at) => {
      for (const [h, d, t, c, g] of [
        [0, 1.55, 0.75, white, wash],
        [0.78, 1.1, 1, pale, rim],
        [1.35, 1.3, 0.27, white, edge],
      ]) {
        const [x, z] = at(length / 2)
        box(x, y + h, z, length, t, d, c, a, g)
      }
      for (let j = 3; j < length; j += 6) {
        const [x, z] = at(j)
        box(x, y + 0.68, z, 1.3, 1.72, 1.57, white, a, wash)
      }
    })
  }
  const lightwell = (x, z, y, a, w, d) => {
    function tile(u, v, h, width, depth, t, c, l) {
      box(x + u * cos(a) - v * sin(a), y + h, z + u * sin(a) + v * cos(a), width, t, depth, c, a, l)
    }
    tile(0, 0, 0.63, w + 1.8, d + 1.8, 1.55, pale, wash)
    tile(0, 0, 1.49, w + 0.8, d + 0.8, 0.4, umber, rim)
    // The opening itself: shaded stone a storey down, under a single run of louvres.
    tile(0, 0, 1.81, w, d, 0.3, 0x6b5f53, plaster ? [0.07, 0.058, 0.045] : LOUVRE)
    for (let i = -w / 2; i <= w / 2; i += lite ? 3.2 : 1.6) tile(i, 0, 2.02, 0.42, d, 0.3, white, wash)
  }
  for (let j = 0; j < 7; j++) {
    const z = -255 + j * 43
    lightwell(116 + z * 0.103, z, 30.7, -0.105, 18, 28)
  }
  for (const [x, z, a] of [
    [-130, -26, 0.2],
    [-138, 19, -0.57],
    [-114, 57, -0.57],
    [-91, 91, -0.57],
    [-47, 116, 0.22],
    [0, 124, 0.2],
    [40, 103, -0.57],
    [78, 75, -0.57],
    [83, 18, -0.1],
    [79, -28, -0.1],
    [75, -78, -0.1],
    [40, -122, 0.2],
    [-8, -139, 0.2],
    [-55, -120, -0.57],
    [-96, -93, -0.57],
  ]) {
    lightwell(x, z, 21.55, a, 19, 11)
    for (const side of [-1, 1]) {
      const u = side * 12.7
      box(x + u * cos(a), 23, z + u * sin(a), 2, 3, 12, 0x9b968c, a, shadow)
      box(x + u * cos(a), 24.65, z + u * sin(a), 2.3, 0.42, 12.5, white, a, wash)
    }
  }
  for (const [x, z] of [
    [-59, -315],
    [-52, -269],
    [-45, -223],
    [-108, -304],
    [-177, -270],
    [-230, -233],
    [-258, -192],
    [-285, -151],
    [-201, -175],
  ])
    lightwell(x, z, 36.7, -0.55, 35, 26)
  for (const [x, z] of [
    [-167, 75],
    [-147, 104],
    [-127, 133],
  ]) {
    for (const u of [-33, 33]) lightwell(x + u * 0.835, z - u * 0.55, 21.55, -0.58, 26, 14)
  }
  // Floodlights along the upper balustrade. A second, recessed colonnade
  // gives the openings a sequence of lit and shaded planes.
  edges(court, (len, a, at) => {
    const n = Math.round(len / 8.1)
    for (let i = 0; i < n; i++) {
      const [x, z] = at((len * i) / n, -5)
      box(x, 10, z, 1.5, 21, 1.5, white, a, wash)
      for (const y of [9, 19.8]) box(x, y, z, 3, 0.6, 3, white, a, [1.65, 1.35, 0.83])
    }
    for (const [y, w] of [
      [9.85, 1.82],
      [20.72, 2.75],
      [21.42, 3.3],
      [22.95, 0.95],
    ]) {
      const [x, z] = at(len / 2)
      box(x, y, z, len, 0.21, w, 0x9d896d, a, rim)
    }
  })
}
