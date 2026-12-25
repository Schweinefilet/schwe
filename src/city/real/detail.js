import { harbourLife } from './harbour.js'
import { ferryLife } from './harbourCraft.js'
import { hotelBays } from './abraj.js'
import { precinct, massing } from './precinct.js'
import { opera } from './opera.js'
import { harbourBridge } from './harbourBridge.js'
import { sharedDetail, realUniforms } from './materials.js'
import { apartments, asahi, sumida } from './sumida.js'
import { skytree, SKYTREE } from './skytree.js'
import { seine } from './seine.js'
import { eiffel } from './eiffel.js'
import { workshop, roofscape } from './architecture.js'
import { westminster, thames } from './westminster.js'
import * as THREE from 'three'
import { LIGHTS, isNear } from './cityLight.js'
import { framing } from './camera.js'

// A small local height field for glass reflections, built from the loaded mesh. The
// context map deliberately omits this area. X east, Z south, 8 m cells, 2 m per level.
const SIZE = 1024
// Slate, weathered slate, kawara tile, brown and blue-grey colour steel.
const HOUSE_ROOFS = [0x5b6067, 0x83878b, 0x4a4f57, 0x7d6a5c, 0x66788a, 0x93928e, 0x6b6f74]
const CELL = 8

export function roofField(mesh, city) {
  const { position, bake, top } = mesh.geometry.attributes
  const indices = mesh.geometry.index.array
  const e = mesh.matrixWorld.elements
  // (Mecca's heights in metres: its roofs stand from 100 m below the court to 600 above it.)
  const metres = LIGHTS[city]?.roof === 1
  const pixels = metres ? new Float32Array(SIZE * SIZE).fill(-1e4) : new Uint8Array(SIZE * SIZE)
  const fittings = []
  const diagonals = new Map()
  const ridges = []
  const x = (i) => position.getX(i) * e[0] + e[12]
  const y = (i) => position.getY(i) * e[5] + e[13]
  const z = (i) => position.getZ(i) * e[10] + e[14]
  const grid = (u) => Math.floor(u / CELL + SIZE / 2)
  const landmarkMask = city === 'new-york' ? 15 : 31
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    const h = y(a)
    if ((h < 6 && !metres) || Math.abs(h - y(b)) > 0.3 || Math.abs(h - y(c)) > 0.3 || bake.getZ(a) < 0.75) continue
    const ax = x(a),
      az = z(a),
      bx = x(b),
      bz = z(b),
      cx = x(c),
      cz = z(c)
    const ux = bx - ax,
      uz = bz - az,
      vx = cx - ax,
      vz = cz - az
    const area2 = uz * vx - ux * vz
    if (area2 < 12) continue
    const x0 = Math.max(0, grid(Math.min(ax, bx, cx)))
    const x1 = Math.min(SIZE - 1, grid(Math.max(ax, bx, cx)))
    const z0 = Math.max(0, grid(Math.min(az, bz, cz)))
    const z1 = Math.min(SIZE - 1, grid(Math.max(az, bz, cz)))
    const level = metres ? h : Math.min(255, Math.round(h / (city === 'tokyo' ? 2.5 : 2)))
    for (let j = z0; j <= z1; j++) {
      const dz = (j + 0.5 - SIZE / 2) * CELL - az
      for (let k = x0; k <= x1; k++) {
        const dx = (k + 0.5 - SIZE / 2) * CELL - ax
        const v = dx * uz - dz * ux
        const u = dz * vx - dx * vz
        if (u < 0 || v < 0 || u + v > area2) continue
        const p = j * SIZE + k
        pixels[p] = Math.max(pixels[p], level)
      }
    }
    // Small-scale architectural texture, never added to surveyed landmarks or pitched
    // roofs. Inscribe each piece inside one roof triangle, including on concave blocks.
    if (top.getY(a) & landmarkMask || h < top.getX(a) - 0.5 || h < (city === 'tokyo' ? 7 : 9)) continue
    const ab = Math.hypot(ux, uz),
      ac = Math.hypot(vx, vz),
      bc = Math.hypot(bx - cx, bz - cz)
    const perimeter = ab + ac + bc
    const radius = area2 / perimeter
    const seed = bake.getY(a)
    // A matched pair of right triangles is a rectangular patch, even on
    // a building with a courtyard. Use the actual eaves and align the pitch
    // with its longer edge. Do not touch sloping or landmark geometry.
    // Tokyo's small houses: two in three of those under four storeys, as the view from Skytree shows them.
    const house = city === 'tokyo' && h < 13.5 && (seed * 53.7) % 1 < 0.66 && mesh.geometry.attributes.kind.getX(a) < 0.5
    if ((house || ((city === 'london' || city === 'paris') && h < (city === 'london' ? 18 : 30))) && radius > 1.3) {
      const [u, v, w] = ab > ac && ab > bc ? [a, b, c] : ac > bc ? [c, a, b] : [b, c, a]
      const key = Math.min(u, v) * position.count + Math.max(u, v)
      const d = diagonals.get(key)
      if (d == null) diagonals.set(key, w)
      else if (Math.hypot(x(u) + x(v) - x(w) - x(d), z(u) + z(v) - z(w) - z(d)) < 1.2) {
        const long = Math.max(ab, ac, bc)
        const side = Math.min(ab, ac, bc)
        if (side < (house ? 12 : 23) && long < (house ? 24 : 65) && Math.abs(ab * ab + ac * ac + bc * bc - 2 * long * long) < 0.12 * area2) {
          const dist = (i, j) => Math.hypot(x(i) - x(j), z(i) - z(j))
          const end = dist(u, w) > dist(v, w) ? u : v
          const length = dist(end, w)
          const height = Math.min(side * (house ? 0.27 : 0.24), city === 'london' ? 3.4 : 2.6)
          ridges.push({
            x: (x(u) + x(v)) / 2,
            z: (z(u) + z(v)) / 2,
            y: h - 0.12,
            angle: Math.atan2(z(w) - z(end), x(end) - x(w)),
            width: length,
            depth: side,
            height,
            shade: house ? HOUSE_ROOFS[Math.floor(seed * 997) % HOUSE_ROOFS.length] : city === 'london' ? 0x51555a : seed > 0.3 ? 0x86888a : 0x515561,
          })
        }
      }
    }
    if (radius < 1.6 || seed < 0.15) continue
    const px = ax + (ux * ac + vx * ab) / perimeter
    const pz = az + (uz * ac + vz * ab) / perimeter
    const angle = ab < ac ? Math.atan2(-uz, ux) : Math.atan2(-vz, vx)
    const chimney = (city === 'london' || city === 'paris') && h < 35
    const width = Math.min(1.5 * radius, chimney ? 3.6 : 5 + seed * 9)
    const height = chimney ? 1.7 + seed : Math.min(width * 0.6, 2.2 + seed * 3)
    fittings.push({
      x: px,
      y: h + height / 2 - 0.1,
      z: pz,
      angle,
      width,
      depth: width * 0.6,
      height,
      shade: chimney ? 0x8b7565 : city === 'tokyo' ? (seed > 0.4 ? 0xd8d6d0 : 0x9fa1a1) : seed > 0.6 ? 0xb0afaa : 0x656469,
    })
  }
  if (city === 'tokyo') {
    // Bound the shaft and galleries without turning the whole lattice into a solid wall.
    const [x, z] = SKYTREE
    for (const [radius, height] of [[31, 356], [21, 455], [10, 498], [4, 634]]) {
      for (let j = grid(z-radius); j <= grid(z+radius); j++)
        for (let i = grid(x-radius); i <= grid(x+radius); i++)
          if (Math.hypot((i-SIZE/2+0.5)*CELL-x,(j-SIZE/2+0.5)*CELL-z) <= radius)
            pixels[j*SIZE+i] = Math.round(height/2.5)
    }
    pixels[grid(z)*SIZE+grid(x)] = Math.round(634/2.5)
  }
  if (metres) return { pixels, fittings, ridges }
  const texture = new THREE.DataTexture(pixels, SIZE, SIZE, THREE.RedFormat)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return { texture, fittings, ridges }
}

// Scatter foliage only on mapped green space. The cover channels encode parks
// and woodland separately. This is texture within those areas, not a tree survey.
function canopy(cover, ground, city, lite) {
  const step = lite ? 16 : 10
  const canvas = document.createElement('canvas')
  const w = (canvas.width = Math.ceil((city.halfLength * 2) / step))
  const h = (canvas.height = Math.ceil((city.halfWidth * 2) / step))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const read = (image) => {
    ctx.drawImage(image, 0, 0, w, h)
    return ctx.getImageData(0, 0, w, h).data
  }
  const green = read(cover.image)
  const base = read(ground.image)
  const trees = []
  const a = (city.axisBearing * Math.PI) / 180
  const sin = Math.sin(a),
    cos = Math.cos(a)
  let state = 42
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const p = (j * w + i) * 4
      if (base[p + 1] > 10 || base[p] < 110 || rand() > (green[p + 1] + 0.37 * green[p]) / 255) continue
      const u = (((i + rand()) / w) * 2 - 1) * city.halfLength
      const v = (((j + rand()) / h) * 2 - 1) * city.halfWidth
      const width = 5 + rand() * 8
      if(city.id === 'sydney' && Math.abs(u)<78 && Math.abs(v)<134) continue
      trees.push({
        x: u * sin + v * cos,
        z: -u * cos + v * sin,
        y: width * 0.55,
        angle: rand() * Math.PI,
        width,
        depth: width * (0.75 + rand() * 0.5),
        height: width * (0.72 + rand() * 0.55),
        shade: city.id === 'sydney' ? [0x414f2f,0x35442d,0x545f37,0x3a4829][Math.floor(rand()*4)] : rand() > 0.68 ? 0x50482d : 0x31422b,
      })
    }
  }
  return trees
}

function instances(geometry, items, leaves = false) {
  const foliage = geometry.type === 'IcosahedronGeometry'
  if (foliage) {
    const points = geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(points, i)
      p.multiplyScalar(1 + 0.21 * Math.sin(p.x * 25 + p.y * 39 + p.z * 17))
      points.setXYZ(i, p.x, p.y, p.z)
    }
  }
  const material = new THREE.MeshStandardMaterial({ flatShading: !foliage, roughness: 0.94 })
  if (foliage) {
    // Stable dither at the edges of the crown as the camera moves.
    material.alphaHash = true
    material.opacity = 0.76
  }
  // These meshes share the cloud deck with the city. A direct sun on a grey day
  // otherwise turns every chimney and treetop into a white specular point.
  material.userData.sun = { value: 1 }
  material.onBeforeCompile = (shader) => {
    if (leaves) {
      shader.uniforms.uSnow = realUniforms.uSnow
      // Break up the silhouette with gaps between sunlit clusters and their understory.
      shader.vertexShader =
        'varying vec3 vCrown;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCrown = position;')
      shader.fragmentShader =
        'uniform float uSnow; varying vec3 vCrown;\n' +
        shader.fragmentShader.replace(
          '#include <alphahash_fragment>',
          `
        float leaf = fract(52.982 * fract(dot(floor(vCrown*33.0),vec3(0.067,0.00583,0.176))));
        diffuseColor.rgb *= (0.54+0.87*leaf)*(0.83+vCrown.y);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.83,0.87,0.92), uSnow*leaf*smoothstep(-0.05,0.43,vCrown.y));
        diffuseColor.a *= 0.39+leaf;
        #include <alphahash_fragment>
      `,
        )
    }
    if (material.userData.shared) return
    shader.uniforms.uDirect = material.userData.sun
    shader.fragmentShader =
      'uniform float uDirect;\n' +
      shader.fragmentShader.replace(
        '#include <aomap_fragment>',
        '#include <aomap_fragment>\nreflectedLight.directDiffuse *= uDirect; reflectedLight.directSpecular *= uDirect * 0.3;',
      )
  }
  const mesh = new THREE.InstancedMesh(geometry, material, items.length)
  const pose = new THREE.Object3D()
  const color = new THREE.Color()
  items.forEach((p, i) => {
    pose.position.set(p.x, p.y, p.z)
    pose.rotation.y = p.angle
    pose.scale.set(p.width, p.height, p.depth)
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
    mesh.setColorAt(i, color.setHex(p.shade))
  })
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// The same field for a city on hills: the roofs and the land together, then the land by itself (LIGHTS' relief). The Opera
// House's podium and shells and the bridge's pylons, which the city's mesh leaves out, stand in it as solids; the deck, 50 m
// over open water, does not.
export function landField(texture, height, relief, solids) {
  const roofs = texture.image.data
  const data = new Uint8Array(SIZE * SIZE * 2)
  const metres = (i) => (i + 0.5 - SIZE / 2) * CELL
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const p = j * SIZE + i
    const h = height(metres(i), metres(j))
    data[p * 2] = Math.max(roofs[p], Math.round(h / 2))
    data[p * 2 + 1] = Math.min(255, Math.round((h * 255) / relief))
  }
  const raise = (x, z, y) => {
    const i = Math.floor(x / CELL + SIZE / 2)
    const j = Math.floor(z / CELL + SIZE / 2)
    const p = (j * SIZE + i) * 2
    data[p] = Math.max(data[p], Math.round(y / 2))
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3()
  for (const { attributes: { position }, index } of solids) {
    const n = index ? index.count : position.count
    const at = (v, k) => v.fromBufferAttribute(position, index ? index.getX(k) : k)
    for (let k = 0; k < n; k += 3) {
      at(a, k); at(b, k + 1); at(c, k + 2)
      const steps = Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / (CELL / 2))
      for (let u = 0; u <= steps; u++) for (let v = 0; v <= steps - u; v++) {
        q.copy(a).multiplyScalar(1 - (u + v) / steps).addScaledVector(b, u / steps).addScaledVector(c, v / steps)
        raise(q.x, q.z, q.y)
      }
    }
  }
  texture.dispose()
  const out = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGFormat)
  out.magFilter = out.minFilter = THREE.LinearFilter
  out.needsUpdate = true
  return out
}

// The field in metres, roofs and land together and then the land by itself, as half floats: exact to 6 cm by the court and to
// half a metre on the highest ridge, and as good below nought as above it. `solids`: footprints the city's mesh leaves out, as
// { x, z, w, d, a, top }, and `halls`: flat-topped geometry in local metres.
export function metreField(roofs, height, { solids = [], halls = [] } = {}) {
  const at = (i) => (i + 0.5 - SIZE / 2) * CELL
  const cell = (u) => Math.floor(u / CELL + SIZE / 2)
  const raise = (i, j, y) => {
    if (i >= 0 && j >= 0 && i < SIZE && j < SIZE) roofs[j * SIZE + i] = Math.max(roofs[j * SIZE + i], y)
  }
  for (const { x, z, w, d, a, top } of solids) {
    const r = Math.hypot(w, d) / 2
    for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) {
      const dx = at(i) - x, dz = at(j) - z
      if (Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) <= w / 2 && Math.abs(dz * Math.cos(a) - dx * Math.sin(a)) <= d / 2) raise(i, j, top)
    }
  }
  const v = [0, 1, 2].map(() => new THREE.Vector3())
  for (const { attributes: { position }, index } of halls) {
    const n = index ? index.count : position.count
    for (let k = 0; k < n; k += 3) {
      const [a, b, c] = v.map((p, m) => p.fromBufferAttribute(position, index ? index.getX(k + m) : k + m))
      const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)
      if (Math.abs(area) < 1e-3 || Math.max(a.y, b.y, c.y) - Math.min(a.y, b.y, c.y) > 0.1) continue
      for (let j = cell(Math.min(a.z, b.z, c.z)); j <= cell(Math.max(a.z, b.z, c.z)); j++)
        for (let i = cell(Math.min(a.x, b.x, c.x)); i <= cell(Math.max(a.x, b.x, c.x)); i++) {
          const x = at(i), z = at(j)
          const s = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / area
          const t = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / area
          if (s >= 0 && t >= 0 && s + t <= 1) raise(i, j, a.y)
        }
    }
  }
  const half = THREE.DataUtils.toHalfFloat
  const data = new Uint16Array(SIZE * SIZE * 2)
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const p = j * SIZE + i
    const land = height(at(i), at(j))
    data[p * 2] = half(Math.max(roofs[p], land))
    data[p * 2 + 1] = half(land)
  }
  const out = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGFormat, THREE.HalfFloatType)
  out.magFilter = out.minFilter = THREE.LinearFilter
  out.needsUpdate = true
  return out
}

// Hong Kong's landmarks have sloping roofs, curved shells and stepped tops, which roofField's flat triangles miss. Raises the field
// to each upward face at the cell's middle. Left out: masts, trusses and the wheel, thinner than a cell; and the block that
// bridges the government offices' door, which would close it (a height field has no openings).
export function raiseLandmarks(mesh, roofs) {
  const { position, top } = mesh.geometry.attributes
  const ix = mesh.geometry.index.array
  const e = mesh.matrixWorld.elements
  const at = (i) => [position.getX(i) * e[0] + e[12], position.getY(i) * e[5] + e[13], position.getZ(i) * e[10] + e[14]]
  const cell = (u) => Math.floor(u / CELL + SIZE / 2)
  for (let k = 0; k < ix.length; k += 3) {
    const l = top.getY(ix[k]) & 31
    if (!l || l === 14 || l === 15 || l === 19) continue
    const a = at(ix[k]), b = at(ix[k + 1]), c = at(ix[k + 2])
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
    if (Math.abs(area) < 1e-2) continue
    const mx = (a[0] + b[0] + c[0]) / 3 + 14, mz = (a[2] + b[2] + c[2]) / 3 - 812
    if (l === 9 && Math.abs(mx * 0.963 + mz * 0.269) < 24) continue
    for (let j = cell(Math.min(a[2], b[2], c[2])); j <= cell(Math.max(a[2], b[2], c[2])); j++)
      for (let i = cell(Math.min(a[0], b[0], c[0])); i <= cell(Math.max(a[0], b[0], c[0])); i++) {
        if (i < 0 || j < 0 || i >= SIZE || j >= SIZE) continue
        const x = (i + 0.5 - SIZE / 2) * CELL - a[0], z = (j + 0.5 - SIZE / 2) * CELL - a[2]
        const s = (x * (c[2] - a[2]) - (c[0] - a[0]) * z) / area
        const t = ((b[0] - a[0]) * z - x * (b[2] - a[2])) / area
        if (s < 0 || t < 0 || s + t > 1) continue
        const p = j * SIZE + i
        roofs[p] = Math.max(roofs[p], a[1] + s * (b[1] - a[1]) + t * (c[1] - a[1]))
      }
  }
}

// Hong Kong's hills hold tens of thousands of crowns and its lens never turns from the island. What stands outside its widest
// window, drift included, or behind a ridge is not drawn. (190, -1130) and 300 m are where the lens hangs (camera.js).
export function harbourSees(height) {
  const eye = [190, 300, -1130]
  return (x, y, z) => {
    const dx = x - eye[0], dz = z - eye[2]
    if (Math.abs(Math.atan2(dx, dz) + 0.16) > 0.87) return false
    for (let k = 9; k < 40; k++) {
      const t = k / 40
      if (height(eye[0] + dx * t, eye[2] + dz * t) > eye[1] + (y - eye[1]) * t + 6) return false
    }
    return true
  }
}

export function detailLayer(mesh, cover, ground, city, lite, towersBin, meta = {}, height = null) {
  let { texture, pixels, fittings, ridges } = roofField(mesh, city.id)
  const group = new THREE.Group()
  const tall = []
  group.position.set(...city.offset)
  if (ridges.length) {
    const roof = new THREE.BufferGeometry()
    roof.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -0.41, 1, 0, 0.41, 1, 0], 3),
    )
    roof.setIndex([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0])
    roof.computeVertexNormals()
    group.add(instances(roof, ridges))
  }
  const seen = city.id === 'hong-kong' ? harbourSees(height) : null
  if (seen) fittings = fittings.filter((p) => seen(p.x, p.y, p.z))
  group.add(instances(new THREE.BoxGeometry(), lite ? fittings.filter((p) => p.width > 5) : fittings))
  let trees = canopy(cover, ground, city, lite)
  if (city.id === 'mecca') {
    const from = group.children.length
    precinct(group, lite)
    const trim = workshop()
    hotelBays(mesh, trim, lite)
    trim.build(group)
    // The far shadow map draws them too: the tower's shadow is longer than the near one.
    tall.push(...group.children.slice(from))
    texture = metreField(pixels, height, massing(tall))
  }
  if (city.id === 'hong-kong') {
    raiseLandmarks(mesh, pixels)
    texture = metreField(pixels, height)
  }
  if (city.id === 'sydney') {
    const kit = workshop()
    opera(kit, lite)
    harbourBridge(kit, lite)
    const from = group.children.length
    kit.build(group)
    const landmarks = group.children.slice(from)
    tall.push(...landmarks)
    const solid = ['ceramic', 'podium', 'granite']
    texture = landField(texture, height, LIGHTS.sydney.relief, landmarks.filter((m) => solid.includes(m.geometry.userData.surface)).map((m) => m.geometry))
  }
  if (city.id === 'tokyo') {
    const kit = workshop({ tokyo: true, landmark: true })
    skytree(kit)
    const from = group.children.length
    kit.build(group)
    // The far shadow map draws it too: at dawn its shadow crosses the river and the city behind the lens.
    tall.push(...group.children.slice(from))
    const bank = workshop({ tokyo: true })
    for (const { x,y,z,width,height,angle } of fittings) {
      if (x < -1500 || x > 400 || z < -490 || z > 850 || (lite && width <= 5)) continue
      const h = y + height/2
      // Vent caps and louvres sit directly on their host plant boxes.
      const d = Math.min(width*0.42,2.8)
      bank.box(x,h+0.19,z,d,0.44,d,0xa6a9aa,0,null,'drum')
      if (!lite) for (const sign of [-1,1])
        bank.box(x+Math.sin(angle)*width*0.302*sign,y,z+Math.cos(angle)*width*0.302*sign,width*0.82,height*0.6,0.12,0x8d9295,-angle)
    }
    sumida(bank, trees, lite, meta.streets)
    asahi(bank)
    apartments(mesh, bank, lite)
    bank.build(group)
  }
  if (city.id === 'london') {
    const kit = workshop()
    westminster(kit)
    thames(kit, trees)
    // Step back the plant rooms on distant Overture towers.
    const blocks = new Float32Array(towersBin)
    for (let i = 0; i < blocks.length; i += 6) {
      const [x, z, w, d, angle, h] = blocks.subarray(i, i + 6)
      if (h < 60 || z > 300 || x < -1500 || z < -5700) continue
      kit.box(x, h + 1.7, z, w * 1.7, 3.6, d * 1.8, 0x959896, angle)
      kit.box(x + w * 0.17, h + 4.3, z, d * 0.9, 6 + (i % 5), d, 0x687079, angle)
      if (i % 5 === 0) kit.box(x, h + 12, z, 0.71, 21, 0.71, 0x656664)
    }
    roofscape(mesh, kit, city.id, lite)
    kit.build(group)
  }
  if (city.id === 'paris') {
    const tower = workshop({ tower: true })
    eiffel(tower)
    const from = group.children.length
    tower.build(group)
    // The far shadow map draws the tower too: a low sun throws its shadow for kilometres.
    tall.push(...group.children.slice(from))
    const banks = workshop()
    seine(banks, trees)
    roofscape(mesh, banks, city.id, lite)
    banks.build(group)
  }
  if (height) for (const tree of trees) tree.y += height(tree.x, tree.z)
  if (seen) trees = trees.filter((t) => seen(t.x, t.y + t.height / 2, t.z))
  const leaves = city.id !== 'new-york'
  if (leaves) {
    const count = trees.length
    for (let j = 0; j < count; ++j) {
      const t = trees[j]
      if ((city.id === 'sydney' ? Math.hypot(t.x,t.z)>1400 : seen ? t.z > 900 : t.x > -800) || t.width < 7) continue
      for (let i = 0; i < (lite ? 2 : 4); i++) {
        const a = t.angle + i * 1.57
        trees.push({
          ...t,
          x: t.x + Math.cos(a) * t.width * 0.33,
          z: t.z + Math.sin(a) * t.depth * 0.31,
          y: t.y + t.height * (0.11 + Math.sin(j + i) * 0.13),
          width: t.width * 0.59,
          depth: t.depth * 0.66,
          height: t.height * 0.68,
        })
      }
    }
  }
  if (city.id === 'paris') {
    // Crowns are drawn with a hashed alpha, which a GPU cannot sort out by itself. Nearest the lens first, those behind
    // are rejected before they are shaded: the same picture for less.
    const { at, bearing, distance } = framing(city.id, 16 / 9)
    const x = at[0] - Math.sin(bearing * Math.PI / 180) * distance
    const z = -at[2] + Math.cos(bearing * Math.PI / 180) * distance
    trees.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
  }
  // (On the hills a crown is a few pixels across: twenty faces do for it.)
  const hill = seen ? trees.filter((t) => t.z > 900) : []
  if (seen) trees = trees.filter((t) => t.z <= 900)
  group.add(instances(new THREE.IcosahedronGeometry(0.5, lite ? 0 : 1), trees, leaves))
  if (hill.length) group.add(instances(new THREE.IcosahedronGeometry(0.5, 0), hill, leaves))
  const update = city.id === 'sydney' ? harbourLife(group) : city.id === 'hong-kong' ? ferryLife(group) : null
  if (isNear(city.id)) for (const { material } of group.children) sharedDetail(material, city, lite)
  return { group, tall, texture, update }
}
