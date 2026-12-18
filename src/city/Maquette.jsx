import { precinct } from './real/precinct.js'
import { meccaTops } from './mecca.js'
import { opera } from './real/opera.js'
import { harbourBridge } from './real/harbourBridge.js'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { buildingMaterial, floorMaterial, plasterUniforms, plinthMaterial } from './plaster.js'
import { buildingTops as newYorkTops } from './newYork.js'
import { londonTops } from './london.js'
import { cityGeometry, workshop } from './real/architecture.js'
import { skytree } from './real/skytree.js'
import { asahi } from './real/sumida.js'
import { elevation, harbourGround, valleyGround } from './real/terrain.js'
import { sydneyTops } from './sydney.js'
import { tokyoTops } from './tokyo.js'
import { parisTops } from './paris.js'
import { obstructionLights, splitByFlags } from './solids.js'

// One city: its buildings (public/models/<city>.glb), the plinth they stand on with water inlaid, and the
// patch of studio floor under it.

export const PLINTH_DEPTH = 130 // the slab's thickness in the model's metres: about 3 cm at 1:5000

// What each city's night needs to know about its buildings (solids.js), worked out once at load.
const TOPS = { mecca: meccaTops, 'new-york': newYorkTops, london: londonTops, paris: parisTops, tokyo: tokyoTops, sydney: sydneyTops }

// The file's one mesh, kept under its own node: its positions are quantized, and the node's transform
// is what turns them back into metres. Its attributes are set up once (the photoreal New York shares it).
export function prepareModel(scene, city) {
  let mesh = null
  scene.traverse((o) => {
    if (!o.isMesh) return
    // GLTFLoader names COLOR_0 `color`; ours is baked occlusion and a seed, not a colour.
    const g = o.geometry
    if (g.getAttribute('color')) {
      g.setAttribute('bake', g.getAttribute('color'))
      g.deleteAttribute('color')
    }
    // Each building's height, kind and landmark (the city's night needs them), and the tall roofs, which
    // carry red lights.
    if (!g.userData.peaks) {
      o.updateWorldMatrix(true, false)
      const { tops, kinds, peaks, centres } = TOPS[city.id](g, o.matrixWorld)
      g.setAttribute('top', new THREE.BufferAttribute(tops, 2))
      g.setAttribute('kind', new THREE.BufferAttribute(kinds, 4, true))
      g.userData.peaks = peaks
      g.userData.centres = centres
      splitByFlags(g)
    }
    mesh = o
  })
  return mesh
}

export default function Maquette({ city, onReady }) {
  const { scene } = useGLTF(city.glb, false, true)
  const map = useLoader(THREE.TextureLoader, city.ground)
  const mesh = useRef()
  const frames = useRef(0)

  const { model, lights } = useMemo(() => {
    const buildings = buildingMaterial(city.id, city.offset)
    const src = prepareModel(scene, city)
    const tokyo = city.id === 'tokyo'
    const sydney = city.id === 'sydney'
    const mecca = city.id === 'mecca'
    const o = mecca || tokyo || sydney ? src.clone() : src
    const lights = obstructionLights(o.geometry.userData.peaks, plasterUniforms)
    let group
    if (mecca) {
      group = new THREE.Group()
      group.add(o)
      precinct(group, false, true)
    }
    if (sydney) {
      group = new THREE.Group()
      group.add(o)
      const kit = workshop({ plaster: true })
      opera(kit, false)
      harbourBridge(kit, false)
      kit.build(group)
    }
    if (tokyo) {
      group = new THREE.Group()
      o.geometry = cityGeometry(src, city, map.image)
      group.add(o)
      const kit = workshop({ tokyo, landmark: true, plaster: true })
      skytree(kit)
      kit.build(group)
      const bank = workshop({ tokyo, plaster: true })
      asahi(bank)
      bank.build(group)
    }
    // The mesh is two groups (splitByFlags): the plain city, then the solids with the rarer lights.
    o.material = [buildingMaterial(city.id, city.offset, { plain: true }), buildings]
    o.castShadow = o.receiveShadow = true
    o.frustumCulled = false
    mesh.current = o
    return { model: group ?? scene, lights }
  }, [scene, city, map])

  useEffect(() => () => {
    if (city.id !== 'tokyo' && city.id !== 'sydney' && city.id !== 'mecca') return
    for (const part of model.children) {
      if (part.isInstancedMesh) part.dispose()
      if (part.isInstancedMesh || part.geometry.userData.ownsIndex) part.geometry.dispose()
      for (const material of [part.material].flat()) material.dispose()
    }
    lights.material.dispose()
    lights.geometry.dispose()
  }, [city, model, lights])

  const { plinth, floor, radius } = useMemo(() => {
    map.flipY = false
    map.colorSpace = THREE.NoColorSpace
    map.generateMipmaps = true
    map.minFilter = THREE.LinearMipmapLinearFilter
    map.anisotropy = 8
    map.needsUpdate = true
    const radius = Math.hypot(city.halfLength, city.halfWidth) * 3.2
    return { plinth: plinthMaterial(map, city, PLINTH_DEPTH), floor: floorMaterial(radius), radius }
  }, [map, city])

  useEffect(() => {
    onReady?.(city.id)
  }, [city.id, onReady])

  // Drawn unculled for its first frames, so the mesh is on the GPU before the camera first swings to it.
  useFrame(({ gl, camera, size }) => {
    if (lights) {
      const u = lights.material.uniforms
      u.uPx.value = gl.getPixelRatio()
      u.uScale.value = (camera.projectionMatrix.elements[5] * size.height * u.uPx.value) / 2
    }
    if (frames.current > 3) return
    frames.current++
    mesh.current.frustumCulled = frames.current > 3
  })

  const relief = useMemo(() => city.id === 'mecca' ? valleyGround(elevation(scene), PLINTH_DEPTH) : city.id === 'sydney' ? harbourGround(elevation(scene), PLINTH_DEPTH) : null, [city, scene])
  useEffect(() => () => relief?.dispose(), [relief])
  const turn = Math.PI / 2 - (city.axisBearing * Math.PI) / 180
  return (
    <group position={city.offset}>
      <primitive object={model} />
      {lights && <primitive object={lights} />}
      <mesh rotation-y={turn} position-y={-PLINTH_DEPTH / 2} material={plinth} castShadow receiveShadow>
        {relief ? <primitive object={relief} attach="geometry" /> : <boxGeometry args={[city.halfLength * 2, PLINTH_DEPTH, city.halfWidth * 2]} />}
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-PLINTH_DEPTH} material={floor} receiveShadow>
        <circleGeometry args={[radius, 64]} />
      </mesh>
    </group>
  )
}
