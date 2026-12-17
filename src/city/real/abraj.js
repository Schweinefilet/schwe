// Centroids and axes from the mapped parts. Local coordinates are east, up, south.
export const CLOCK = [-68.3, 447.5, 482.6]
export const hotels = [
  // x, z, transverse width, length, axis, architectural height
  [-135, 349, 37, 77, 0.21, 232],
  [-16, 357, 34, 83, -0.29, 232],
  [-136, 444, 39, 96, 0.044, 279],
  [1, 460, 41, 81, -0.15, 276],
  [-204, 448, 72, 40, 0.2, 232],
  [74, 453, 72, 40, -0.29, 232],
]
const gilt = 0xd3a14e,
  bronze = 0x695446,
  limestone = 0xc6ac8f,
  glass = 0x36474c
const rim = [0.54, 0.32, 0.11],
  warm = [0.077, 0.048, 0.024]
const { sin, cos, PI } = Math

// Each face has its own local XY plane facing outwards. The shader reads
// the same minute as the interface, even when the camera is held still.
const hourRate = PI / 6,
  minuteRate = PI * 2
export const clockAngles = (hour) => [(hour % 12) * hourRate, (hour % 1) * minuteRate]
export const dial = /* glsl */ `
  float hand(vec2 p,float angle,float reach,float width) {
    vec2 axis=vec2(sin(angle),cos(angle));
    float t=dot(p,axis);
    float d=max(abs(dot(p,vec2(axis.y,-axis.x)))-width*(1.-.38*t),max(-.14-t,t-reach));
    float aa=clamp(fwidth(d)*.6,.006,.051);
    return 1.-smoothstep(-aa,aa,d);
  }
  vec3 clockFace(vec2 p, inout vec3 lamp) {
    float r=length(p);
    float a=atan(p.x,p.y);
    float tick=abs(sin(6.*a));
    float aa=clamp(fwidth(r)*.5,.004,.055);
    float splits=smoothstep(.0,.1,tick);
    float mark=(1.-smoothstep(.28,.38,tick))*smoothstep(.63,.65,r)*(1.-smoothstep(.89,.91,r));
    mark*=mix(.62,1.,splits);
    float h=max(hand(p,mod(uHour,12.)*${hourRate},.68,.07),hand(p,fract(uHour)*${minuteRate},.935,.046));
    float black=max(mark,max(h,1.-smoothstep(.07,.12,r)));
    vec3 face=mix(vec3(.87,.82,.68),vec3(.012,.015,.016),black);
    float rosette=.5+.5*sin(32.*a+sin(64.*r))*cos(58.*r);
    vec3 gold=vec3(.79,.46,.11)*(.28+.72*rosette);
    float ring=(1.-smoothstep(.009,.009+aa,abs(r-.60)))*(1.-h);
    face=mix(face,vec3(.65,.43,.16),ring*.72);
    float border=smoothstep(.93-aa,.93+aa,r);
    lamp=mix(mix(vec3(.008,.37,.145),vec3(1.55,1.83,1.69),black),gold*.52,border);
    lamp*=1.-.38*ring;
    return mix(face,gold,border);
  }
`

export function abraj({ box, beam, finish }, lite) {
  const [cx, cy, cz] = CLOCK
  // Hotel blocks. The flanking pairs step back towards their mechanical
  // penthouses. Deep fins divide the window stacks into groups of rooms.
  function block(x, z, w, d, a, base, top, central = false) {
    function part(u, y, v, width, h, depth, c, light, shape) {
      box(x + u * cos(a) - v * sin(a), y, z + u * sin(a) + v * cos(a), width, h, depth, c, a, light, shape)
    }
    const span = top - base
    part(0, base + span / 2, 0, w, span, d, glass, null, 'hotel')
    for (const s of [-1, 1]) {
      for (let j = -4; j <= 4; j++) {
        const side = Math.abs(j) === 4
        const thick = side ? 3.5 : j % 2 ? 1.15 : 1.9
        const colour = side ? limestone : 0xb09879
        part(w * j * 0.119, base + span / 2, d * s * 0.5, thick, span + 1, 2.1, colour, warm)
        part(w * s * 0.5, base + span / 2, d * j * 0.119, 2.1, span + 1, thick, colour, warm)
        if (!lite && j % 2 === 0) part(w * j * 0.119, base + span / 2, (d * 0.5 + 1.1) * s, 0.39, span, 0.26, gilt, rim)
      }
      for (const v of [-1, 1]) {
        part(w * s * 0.465, top + 1, d * v * 0.465, 4, 6, 4, limestone, rim)
        part(w * s * 0.465, top + 6, d * v * 0.465, 3.4, 6, 3.4, gilt, rim, 'spire')
      }
    }
    for (const f of [0.02, 0.33, 0.67, 0.97, 1]) {
      const y = base + span * f
      part(0, y, 0, w + 3, 2.8, d + 3, bronze, warm)
      part(0, y + 1.6, 0, w + 4, 0.65, d + 4, limestone, rim)
    }
    if (central) return
    part(0, top + 5, 0, w * 0.85, 9, d * 0.81, 0x998879, warm, 'hotel')
    part(0, top + 10, 0, w * 0.89, 1.7, d * 0.85, limestone, rim)
    part(0, top + 13, 0, w * 0.64, 5, d * 0.64, glass, warm)
    part(0, top + 16, 0, w * 0.68, 1, d * 0.68, gilt, rim)
    part(0, top + 18, 0, w * 0.36, 4, d * 0.4, bronze, warm)
  }

  for (const [x, z, w, d, a, h] of hotels) {
    const base = Math.abs(x + 68) > 120 ? 51 : 80
    block(x, z, w + 4, d + 3, a, 0, base)
    block(x, z, w, d, a, base, h - 20)
  }
  // The middle step clears the hotels' first stone band (55.5 m) by 2.5 m: level with it, the two flickered.
  for (const [y, w, d] of [
    [24, 185, 189],
    [56.5, 161, 176],
    [76, 139, 164],
  ]) {
    box(-76, y - 16, 417, w, 35, d, 0xac9278, 0.045, warm, 'hotel')
    box(-76, y, 417, w + 3, 2, d + 3, limestone, 0.045, rim)
  }
  block(cx, cz, 68, 46, 0, 78, 356, true)
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) {
      box(cx + u * 24, 224, cz + 24 * s, 4.7, 285, 4, limestone, 0, rim)
      box(cx + u * 24, 224, cz + 26 * s, 2.5, 283, 0.47, bronze, 0, warm)
      box(cx + u * 24, 369, cz + 24 * s, 5, 8, 5, gilt, 0, rim, 'gem')
    }
  }
  const core = (y, w, h, d, c, l = warm, shape) => box(cx, y, cz, w, h, d, c, 0, l, shape)
  // Flared clock corbel, ribbed drum, mosaic surround.
  core(374, 66, 36, 46, bronze, warm, 'hotel')
  for (let i = 0; i < 6; i++) core(390 + i * 4, 70 + 2.4 * i, 4, 51 + 2.1 * i, i % 2 ? limestone : bronze, i % 2 ? warm : rim)
  core(418, 78, 14, 58, 0x493d36, warm)
  core(449, 64, 52, 44, 0x705036, rim)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = cx + s * 31,
        z = cz + t * 22
      box(x, 451, z, 5, 61, 5, bronze, 0, rim, 'drum')
      box(x, 482, z, 5.4, 4, 5.4, gilt, 0, rim, 'ball')
      box(x, 488, z, 3, 10, 3, gilt, 0, rim, 'spire')
      for (let i = -4; i <= 4; i++) {
        box(cx + i * 7, 373, cz + t * 24, 2, 38, 3, limestone, 0, warm)
        box(cx + s * 34, 373, cz + i * 5, 3, 38, 2, limestone, 0, warm)
      }
    }
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2,
      width = i % 2 ? 37 : 43
    const face = (r, y, w, h, d, c, l, shape) => box(cx - sin(a) * r, y, cz + cos(a) * r, w, h, d, c, a, l, shape)
    const r = i % 2 ? 32 : 22
    face(r + 0.4, cy, width + 3, 46, 1.1, gilt, rim)
    face(r + 1.1, cy, width, 43, 0.6, 0xf5e8d8, null, 'dial')
    // Blank mosaic tympanum. No approximation of the inscriptions.
    face(r - 1, 475, width, 13, 6, 0xe0c791, [0.4, 0.31, 0.13])
    face(r + 2, 472, width + 1, 0.75, 1, gilt, rim)
    face(r + 2, 481, width, 0.75, 1, gilt, rim)
    face(r + 2, 421, width + 10, 3, 1, 0x3a554f, [0.025, 0.11, 0.078])
    for (const sign of [-1, 1]) {
      const u = sign * (width * 0.5 + 2.2)
      const column = (y, w, h, c, g) => box(cx + u * cos(a) - sin(a) * (r + 1), y, cz + u * sin(a) + cos(a) * (r + 1), w, h, 2.1, c, a, g)
      column(450, 1.9, 56, bronze, warm)
      column(478, 3.2, 4, gilt, rim)
      column(426, 3.2, 4, gilt, rim)
      for (let j = 0; j < 9; j++) column(430 + j * 5, 2.35, 1.45, gilt, rim)
    }
  }
  core(482, 53, 15, 39, bronze, rim, 'drum')
  core(492, 43, 14, 38, gilt, rim, 'gem')
  core(508, 27, 29, 27, 0x35473b, [0.038, 0.16, 0.088], 'drum')
  core(537, 24, 32, 24, bronze, rim, 'spire')
  core(566, 5, 32, 5, gilt, rim, 'drum')
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5
    const at = (r, y) => [cx + cos(a) * r, y, cz + sin(a) * r]
    for (const [r, y, R, Y] of [
      [20, 488, 11, 510],
      [11, 510, 6, 543],
      [6, 543, 3, 566],
    ])
      beam(at(r, y), at(R, Y), 1.35, gilt, [0.47, 0.54, 0.18])
  }
  for (const [y, d] of [
    [497, 31],
    [517, 26],
    [544, 15],
    [564, 9],
    [577, 6],
  ])
    core(y, d, 2, d, gilt, rim, 'drum')
  finish('metal', () => core(589.5, 23, 23, 7, 0xffcf68, [1.05, 0.73, 0.2], 'crescent'))
}

// Work along the upper edge of each mapped hotel wall. Use the triangle's
// lower corner to stop the ribs at the true foundation on sloping ground.
export function hotelBays(mesh, kit, lite) {
  const { position, bake, top } = mesh.geometry.attributes
  const ix = mesh.geometry.index.array,
    e = mesh.matrixWorld.elements
  const x = (i) => position.getX(i) * e[0] + e[12]
  const y = (i) => position.getY(i) * e[5] + e[13]
  const z = (i) => position.getZ(i) * e[10] + e[14]
  for (let j = 0; j < ix.length; j += 3) {
    let a = ix[j],
      b = ix[j + 1],
      c = ix[j + 2]
    if (Math.hypot(x(a), z(a)) > (lite ? 620 : 930)) continue
    const h = top.getX(a)
    if (y(a) < h - 1) [a, b, c] = [b, c, a]
    else if (y(b) < h - 1) [a, b, c] = [c, a, b]
    if (y(a) < h - 0.3 || y(b) < h - 0.3 || h - y(c) < 40) continue
    const dx = x(b) - x(a),
      dz = z(b) - z(a),
      length = Math.hypot(dx, dz)
    if (length < 6) continue
    const seed = bake.getY(a)
    const n = Math.ceil(length / (seed > 0.6 ? 5.8 : 8.5))
    const along = (u, Y, w, t, d, color, g) => kit.box(x(a) + u * dx, Y, z(a) + u * dz, w, t, d, color, Math.atan2(dz, dx), g)
    const tone = seed > 0.55 ? 0xb79a74 : 0xc4b59e
    along(0.5, h + 0.5, length, 1.2, 1.7, tone, warm)
    along(0.5, h - 3, length, 2.35, 1.35, bronze, warm)
    along(0.5, h - 4.4, length, 0.55, 1.88, limestone, [0.16, 0.107, 0.064])
    for (let k = 0; k < n; k++) {
      const rise = h - y(c)
      along(k / n, h - rise * 0.5, 0.59 + seed, rise, 1.5, tone, warm)
      if (!lite) along(k / n, h - 2, 1.5 + seed, 8 + seed * 6, 2.4, tone, warm)
    }
    if (seed < 0.5 && !lite) for (let t = 10; t < h - y(c); t += 14) along(0.5, h - t, length, 0.81, 1.28, tone, warm)
  }
}
