import { lampMap } from './london.js'
import { centre, illuminated } from './eiffel.js'
import { cityGeometry, towerPower } from './architecture.js'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { now } from '../../core/clock.js'
import { blendLook, localHour } from '../look.js'
import { prepareModel } from '../Maquette.jsx'
import { buildingMaterial, cityClock, plasterUniforms } from '../plaster.js'
import { signSpill } from '../newYork.js'
import { obstructionLights } from '../solids.js'
import Precip from '../Precip.jsx'
import { elevation, landGround } from './terrain.js'
import { detailLayer } from './detail.js'
import { cityLights, lampPools } from './cityLights.js'
import { harbourLamps, lampColumns } from './quays.js'
import { ferryColumns, harbourfrontLamps, islandLights } from './waterfront.js'
import { haramLamps } from './haram.js'
import { expressway } from './sumida.js'
import { framing, nearPlane } from './camera.js'
import { CAM, LOOK, RAD, STILL, fitShadow, nightMonth, nightNumber } from '../rig.js'
import { Atmosphere } from './atmosphere.js'
import { CLOUDS_GLSL } from './clouds.js'
import { NIGHT_EXPOSURE, exposureFor, realLookFor } from './look.js'
import { groundGeometry, realBuildingMaterial, realGroundMaterial, realUniforms, towerGeometry } from './materials.js'
import { LIGHTS, LightVolume, clearNear, SPECTRAL_GLSL, WideShadow, fitPlinth, lightUniforms, isNear, lowSunBalance, easedContrast, lensVeil, skySettings, nearExposure, nyExposure, shadowPoints, skyScale, twilightTint, viewPoints, viewUniform } from './cityLight.js'
import { Pipeline } from './pipeline.js'

// New York, Paris and London as photographs: the same models and the same live sun and weather as the studio,
// rendered the way current game engines render cities (docs/rendering-research.md, docs/paris/
// rendering-research.md, docs/london/rendering-research.md): a physically based sky and atmosphere with aerial perspective, image-based light
// from that sky, procedural PBR facades, water with reflections, temporal antialiasing, bloom and a filmic
// tone curve. Its own render loop (pipeline.js). STYLES holds the photographic settings for each city.
//
// ?fx=-taa,-ssr (or any of the names in FX) turns techniques off, to compare.

const params = new URLSearchParams(location.search)
// (A '+' in a query string arrives as a space: either spelling turns a trial on.)
const fxList = (params.get('fx') ?? '').split(',').map((f) => f.trim())
const off = new Set(fxList.filter((f) => f.startsWith('-')).map((f) => f.slice(1)))
export const FX = Object.fromEntries(['aerial', 'ibl', 'pbr', 'ssr', 'taa', 'bloom', 'clouds', 'wet', 'grade', 'shafts'].map((k) => [k, !off.has(k)]))
// Force contact shadows on other views with ?fx=+gtao.
FX.gtao = fxList.some((f) => f.replace(/^\+/, '') === 'gtao')
// The tone curve: ACES (three's ACESFilmicToneMapping, Narkowicz's fit of the ACES output transform), or
// AgX with ?tm=agx to compare. Against the reference photographs ACES carries their contrast and the
// harbour's saturated blue by day and their amber at night, where AgX flattens both
// (docs/rendering-research.md, docs/shots/*-agx.jpg).
const TONE = { agx: THREE.AgXToneMapping, aces: THREE.ACESFilmicToneMapping }[params.get('tm')] ?? null

// The night gains are relative to the studio. air is the fraction of the near and distant
// rays used when integrating haze, calibrated against the views in docs/cinema.md.
export const STYLES = {
  'new-york': { windowGain: 0.37, streetGain: 2.8, air: [0.055, 0.31], greyKey: 0.22, tone: THREE.ACESFilmicToneMapping, balance: [1, 1, 1], saturation: 1.12, contrast: 1.14 },
  paris: { windowGain: 0.91, streetGain: 2.6, air: [0.27, 0.9], greyKey: 0.12, tone: THREE.ACESFilmicToneMapping, balance: [1.03, 1, 0.99], saturation: 1.06, contrast: 1.18 },
  sydney: { windowGain: 0.8, streetGain: 2.4, openSky: true, rainGlow: 0.045, greyKey: 0.1, air: [0.3, 1.2], tone: THREE.ACESFilmicToneMapping, balance: [1, 1, 1], saturation: 1.05, contrast: 1.17 },
  mecca: { windowGain: 0.6, streetGain: 1.6, rainGlow: 0.045, openSky: true, greyKey: 0.14, air: [0.3, 1.2], tone: THREE.ACESFilmicToneMapping, balance: [1.025, 1, 0.985], saturation: 1.01, contrast: 1.04 },
  tokyo: { windowGain: 0.95, streetGain: 4.1, rainGlow: 0.07, openSky: true, greyKey: 0.1, air: [0.2, 1.1], tone: THREE.ACESFilmicToneMapping, balance: [1.01, 1, 0.995], saturation: 1.06, contrast: 1.08 },
  'hong-kong': { windowGain: 1.15, streetGain: 2.4, openSky: true, rainGlow: 0.15, greyKey: 0.1, air: [0.14, 0.62], tone: THREE.ACESFilmicToneMapping, balance: [1, 1, 1], saturation: 1.05, contrast: 1.12 },
  // Cooler stone and stronger street lights along the Thames.
  london: { windowGain: 0.44, streetGain: 2.25, greyKey: 0.16, air: [0.32, 0.84], tone: THREE.ACESFilmicToneMapping, balance: [0.99, 1.01, 1.065], saturation: 1.045, contrast: 1.10 },
}

const halo = new THREE.Vector3()
const LENS = [190, -1130] // where Hong Kong's hangs, in model metres
const maps = (id) => ['ground', 'cover', 'context'].map((part) => `/models/${id}-${part}.png`)
const surroundings = (id) => [`/models/${id}-context.json`, `/models/${id}-context.bin`]
const binary = (loader) => loader.setResponseType('arraybuffer')

// Kick off all six requests together, only for a city the visitor has selected.
export function preloadCity(city) {
  useGLTF.preload(city.glb, false, true)
  useLoader.preload(THREE.TextureLoader, maps(city.id))
  useLoader.preload(THREE.FileLoader, surroundings(city.id), binary)
}

export default function RealCity({ city, weather, lite = false, still = false, onReady, onTone }) {
  const style = STYLES[city.id]
  const near = isNear(city.id)
  const physical = LIGHTS[city.id]
  const ny = city.id === 'new-york'
  const { gl, scene, camera, size } = useThree()
  const { scene: gltf } = useGLTF(city.glb, false, true)
  const [groundMap, coverMap, contextMap] = useLoader(THREE.TextureLoader, maps(city.id))
  // The country round the plinth: its extent, and its towers (scripts/models/context.mjs).
  const [contextJson, towersBin] = useLoader(THREE.FileLoader, surroundings(city.id), binary)
  const sun = useRef()
  const precip = useRef()
  const s = useRef(null)
  const buffer = useMemo(() => new THREE.Vector2(), [])
  const v = useMemo(() => {
    const shot = framing(city.id, size.width / size.height)
    if (CAM) {
      const [bearing, elevation, distance, fov] = CAM
      Object.assign(shot, { bearing, elevation, distance, fov })
      if (CAM.length >= 7) shot.at = CAM.slice(4, 7)
    }
    return shot
  }, [city, size.width, size.height])

  const gpu = useRef(null)
  const { buildings, lights, ground, towers, detail, streets, columns, land } = useMemo(() => {
    const meta = JSON.parse(new TextDecoder().decode(contextJson))
    const o = prepareModel(gltf, city)
    o.updateWorldMatrix(true, false)
    // Without the PBR materials (?fx=-pbr, to compare): the studio's plaster.
    const mats = FX.pbr ? [realBuildingMaterial(city.offset, { plain: true, city: city.id, lite }), realBuildingMaterial(city.offset, { city: city.id, lite })] : [buildingMaterial(city.id, city.offset, { plain: true }), buildingMaterial(city.id, city.offset)]
    const geometry = cityGeometry(o, city, groundMap.image)
    const height = physical?.relief ? elevation(gltf) : null
    const detail = detailLayer({geometry, matrixWorld: o.matrixWorld}, coverMap, groundMap, city, lite, towersBin, meta, height)
    if (near && !physical.lamps.span) detail.pools = lampMap(detail.group, physical.lamps)
    if (FX.pbr) for (const m of mats) m.userData.uniforms.uHeights.value = detail.texture
    const buildings = new THREE.Mesh(geometry, mats)
    buildings.matrixAutoUpdate = false
    // The model's own transform (it is quantized), then where the city stands on the studio floor.
    buildings.matrix.copy(o.matrixWorld).premultiply(new THREE.Matrix4().makeTranslation(...city.offset))
    buildings.castShadow = buildings.receiveShadow = true
    buildings.frustumCulled = false
    // Use the detailed model's 60 m threshold for Tokyo's distant roof lights too.
    const peaks = [...o.geometry.userData.peaks]
    if (city.id === 'tokyo') {
      const t = new Float32Array(towersBin)
      for (let i = 0; i < t.length; i += 6) if (t[i + 5] >= 60) peaks.push({ x: t[i], y: t[i + 5], z: t[i + 1] })
    }
    const lights = obstructionLights(peaks, plasterUniforms)
    lights.position.set(...city.offset)
    for (const t of [groundMap, coverMap, contextMap]) {
      t.flipY = false
      t.colorSpace = THREE.NoColorSpace
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.anisotropy = 8
      t.needsUpdate = true
    }
    // Straight alpha: the height channel must not be premultiplied into the others.
    contextMap.premultiplyAlpha = false
    const ground = new THREE.Mesh(height ? landGround(city.id, height) : groundGeometry(200000), realGroundMaterial(groundMap, coverMap, { texture: contextMap, box: meta.box }, city, lite))
    ground.rotation.y = Math.PI / 2 - city.axisBearing * RAD
    ground.position.set(...city.offset)
    ground.castShadow = !!height
    ground.receiveShadow = true
    ground.frustumCulled = false
    const towers = new THREE.Mesh(towerGeometry(towersBin, physical?.hills ? height : null), FX.pbr ? realBuildingMaterial(city.offset, { plain: true, city: city.id, lite }) : buildingMaterial(city.id, city.offset, { plain: true }))
    towers.position.set(...city.offset)
    towers.castShadow = towers.receiveShadow = true
    towers.frustumCulled = false
    if (physical) {
      lightUniforms.uShores.value = contextMap
      lightUniforms.uShoresBox.value.set(meta.box.x0, meta.box.x1, meta.box.z0, meta.box.z1)
    }
    // Before the context map goes to the GPU: the far districts' lights read it.
    const front = city.id === 'hong-kong' ? harbourfrontLamps(groundMap.image, height, { map: physical.lamps, half: [city.halfLength, city.halfWidth], lens: LENS }) : null
    const streets = city.id === 'tokyo' ? cityLights(meta, expressway, groundMap, contextMap, city, lite) : front ? cityLights(meta, null, groundMap, contextMap, city, lite, islandLights(height, front)) : null
    if (streets) detail.pools = lampPools(streets.lamps, front ? { children: [] } : detail.group, lite, physical.lamps)
    const quays = city.id === 'sydney' ? harbourLamps(groundMap.image, detail.group, height, { map: physical.lamps, half: [city.halfLength, city.halfWidth], lens: [605, 19] }) : null
    if (quays) detail.pools = lampPools(quays, { children: [] }, lite, physical.lamps)
    if (city.id === 'mecca') detail.pools = haramLamps(detail.group, groundMap.image, height, { map: physical.lamps, half: [city.halfLength, city.halfWidth], axis: city.axisBearing, lite })
    const columns = quays ? lampColumns(quays, groundMap, city) : front ? ferryColumns(front, groundMap, city) : null
    // The hills cast too. The ground is drawn after the shadow map, so this stands in for it, and only then.
    const land = near && height ? new THREE.Mesh(ground.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })) : null
    if (land) {
      land.position.copy(ground.position)
      land.rotation.copy(ground.rotation)
      land.castShadow = true
      land.frustumCulled = land.visible = false
      land.userData.land = true
    }
    return { buildings, lights, ground, towers, detail, streets, columns, land }
  }, [gltf, city, groundMap, coverMap, contextMap, contextJson, towersBin, lite])

  // The meshes' own GPU resources go when they do (the model's geometry is the loader's, shared).
  useEffect(
    () => () => {
      if (buildings.geometry.userData.ownsIndex) buildings.geometry.dispose()
      for (const m of [buildings.material, towers.material, ground.material, lights.material].flat()) m.dispose()
      for (const mesh of detail.group.children) {
        mesh.dispose()
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      detail.texture.dispose()
      if (detail.pools === realUniforms.uPool.value) realUniforms.uPool.value = null
      detail.pools?.dispose()
      streets?.dispose()
      columns?.dispose()
      land?.material.dispose()
      for (const t of [groundMap, coverMap, contextMap]) t.dispose()
      towers.geometry.dispose()
      ground.geometry.dispose()
      lights.geometry.dispose()
    },
    [buildings, towers, ground, lights, detail, streets, columns, land, groundMap, coverMap, contextMap]
  )

  // The GPU side (tables, targets, passes) lives exactly as long as the component is mounted.
  useEffect(() => {
    const atmosphere = new Atmosphere(gl, CLOUDS_GLSL, physical ? { toRgb: SPECTRAL_GLSL } : {})
    const pipeline = new Pipeline(gl, atmosphere, { near, taa: FX.taa, bloom: FX.bloom, ssr: FX.ssr && (!lite || physical?.harbour), smallReflection: lite && physical?.harbour, shaftSteps: (lite && physical?.liteShafts) || 8, sky: near ? skySettings(city.id) : '', lowCloud: FX.aerial && physical?.lowCloud, steady: physical?.steady })
    gpu.current = { atmosphere, pipeline, sky: null }
    const prev = { toneMapping: gl.toneMapping, exposure: gl.toneMappingExposure, autoUpdate: gl.shadowMap.autoUpdate }
    gl.toneMapping = TONE ?? STYLES[city.id].tone
    gl.toneMappingExposure = 1
    gl.shadowMap.autoUpdate = false
    const { target, shadow } = sun.current
    scene.add(target)
    onTone?.('night')

    return () => {
      scene.remove(target)
      shadow.dispose()
      if (import.meta.env.DEV) delete window.__real
      realUniforms.tBuild.value = null
      camera.near = 400
      camera.far = 160000
      camera.updateProjectionMatrix()
      gl.toneMapping = prev.toneMapping
      gl.toneMappingExposure = prev.exposure
      gl.shadowMap.autoUpdate = prev.autoUpdate
      scene.environment = null
      scene.environmentIntensity = 1
      scene.background = null
      gpu.current?.wide?.dispose()
      gpu.current?.volume?.dispose()
      atmosphere.dispose()
      pipeline.dispose()
      gpu.current = null
    }
  }, [gl, scene, camera, lite, city.id, onReady, onTone])

  // Priority 1: this frame's rendering is ours, not React Three Fiber's.
  useFrame((state, dt) => {
    if (!gpu.current) return
    const { atmosphere, pipeline } = gpu.current
    const date = now()
    if (!s.current) {
      const l = realLookFor(city, date, weather?.[city.id])
      blendLook(LOOK.current, l, l, 1)
      s.current = { target: l, at: 0, shadowDir: [0, 0, 0], frames: 4, exposure: 1 }
    }
    const st = s.current
    // Dev: a handle for inspecting the passes from the console or a script.
    if (import.meta.env.DEV) window.__real = { buildings, detail, ground, atmosphere, pipeline, gl, LOOK, s }
    st.at -= dt
    if (st.at <= 0) {
      st.target = realLookFor(city, date, weather?.[city.id])
      cityClock[city.id].uHour.value = localHour(city, date)
      cityClock[city.id].uDay.value = nightNumber(city, date)
      cityClock[city.id].uMonth.value = nightMonth(city, date)
      st.at = 1
    }
    // Weather and light ease in, as in the studio.
    blendLook(LOOK.current, LOOK.current, st.target, still ? 1 : 1 - Math.exp(-dt * 1.6))
    const l = LOOK.current
    if (city.id === 'paris') {
      const { uHour, uMonth } = cityClock.paris
      towerPower.value = Number(illuminated(uMonth.value, uHour.value))
    }

    // The camera: the city's view, drifting.
    const t = STILL || still ? 0 : state.clock.elapsedTime
    const bearing = (v.bearing + 1.65 * Math.sin(t * 2 * Math.PI / 138)) * RAD
    const elevation = (v.elevation + 0.18 * Math.sin(t * 2 * Math.PI / 93)) * RAD
    const flat = v.distance * Math.cos(elevation)
    const x = city.offset[0] + v.at[0]
    const y = v.at[1]
    const z = -v.at[2]
    camera.position.set(x - Math.sin(bearing) * flat, y + v.distance * Math.sin(elevation), z + Math.cos(bearing) * flat)
    camera.lookAt(x, y, z)
    camera.fov = v.fov
    camera.near = CAM?.[7] ?? nearPlane(city.id)
    camera.far = 120000

    // The sky, the tables and the environment: again when the sun or the weather has moved enough.
    // The deck's light on the air: at the cloud's height, or (Paris) above the camera.
    const deckH = Math.max(l.cloudH, Math.ceil((v.distance * Math.sin((v.elevation + 0.18) * RAD) + y + 300) / 100) * 100)
    const key = [...l.sunTrue, l.mieExt, l.cover, l.night, l.rain, deckH].map((x) => x.toFixed(3)).join()
    if (key !== gpu.current.sky) {
      gpu.current.sky = key
      if (physical) atmosphere.uniforms.uTint.value.fromArray(twilightTint(l.alt))
      const env = atmosphere.update({
        mie: { ext: l.mieExt, scat: l.mieScat },
        sunDir: l.sunTrue,
        ground: l.ground,
        skyAlbedo: physical ? 0.12 : 0,
        // Tokyo's lamps are mostly white LEDs: its night air is blue where the others' is amber.
        nightGlow: style.skyglow ? l.nightGlow.map((g, i) => g * style.skyglow[i]) : l.nightGlow,
        cloudLit: l.cloudLit,
        // (Thin clouds leave the cube with the sun, where the sky draws its own: darker than the dusk behind them, its
        // coarse texels came out ringed with light.)
        cloudTh: !FX.clouds ? 2 : physical?.sky?.SPENT ? l.cloudTh + (2 - l.cloudTh) * Math.min(1, Math.max(0, (2 - l.alt) / 3)) * Math.min(1, Math.max(0, (0.5 - l.cover) / 0.2)) : l.cloudTh,
        cloudShift: l.cloudShift,
        // The share of the sky the deck covers lights the air beneath it.
        deck: FX.clouds ? { h: deckH / 1000, sun: l.sunThrough, L: l.cloudLit.map((v) => (v * l.cover) / l.sunE) } : { h: 0, sun: 1, L: [0, 0, 0] },
        cie: FX.clouds ? Math.min(1, Math.max(0, (l.cover - 0.7) / 0.3)) : 0,
      })
      scene.environment = FX.ibl ? env : null
      let sky = atmosphere.skyIrradiance
      if (physical) {
        const k = skyScale(l.alt, sky, l.cover)
        sky = sky.map((v) => v * k)
        scene.environmentIntensity = k
        lightUniforms.uSkyIll.value.fromArray(sky)
        lightUniforms.uAureole.value.fromArray(atmosphere.aureole).multiplyScalar(k)
      }
      st.exposure = near ? nearExposure(l, sky, v, NIGHT_EXPOSURE, physical.meter) : ny ? nyExposure(l, sky, v, NIGHT_EXPOSURE) : exposureFor(l, sky)
    }

    // The sun.
    const sl = sun.current
    const lum = Math.max(...l.sunLight, 1e-6)
    sl.color.setRGB(...l.sunLight.map((e) => e / lum))
    sl.intensity = lum
    if (!FX.ibl) {
      // Without the sky's light, a flat stand-in for it.
      scene.environment = null
    }
    const d = l.sunDir
    const moved = Math.abs(d[0] - st.shadowDir[0]) + Math.abs(d[1] - st.shadowDir[1]) + Math.abs(d[2] - st.shadowDir[2]) > 0.0015
    if (moved || st.frames > 0 || (near && st.view !== v)) {
      st.view = v
      st.frames = Math.max(0, st.frames - 1)
      st.shadowDir = [...d]
      if (ny) {
        fitPlinth(sl, city, d, sl.shadow.mapSize.x)
        gpu.current.wide ??= new WideShadow(gl, [buildings, towers], lite ? 1536 : 3072)
        gpu.current.wide.render(viewPoints(v, size.width / size.height), d)
      } else if (near) {
        const aspect = size.width / size.height
        const fit = physical.near
        fitPlinth(sl, city, d, sl.shadow.mapSize.x, shadowPoints(v, aspect, fit.reach, fit.top, fit.low))
        gpu.current.wide ??= new WideShadow(gl, [buildings, towers, ...detail.tall, land].filter(Boolean), lite ? 1536 : 3072)
        gpu.current.wide.render(shadowPoints(v, aspect, fit.wide, fit.wideTop, fit.low), d, city.offset)
      } else fitShadow(sl, city, d)
      gl.shadowMap.needsUpdate = true
    }

    // The shared uniforms.
    plasterUniforms.uNight.value = l.night
    plasterUniforms.uLit.value = l.lit
    plasterUniforms.uLate.value = l.late
    plasterUniforms.uWet.value = l.wet
    plasterUniforms.uTime.value = t
    detail.update?.(t)
    if (streets) streets.paint.userData.sun.value = FX.clouds ? l.sunThrough : 1
    signSpill(plasterUniforms.uSpill.value, t)
    for (const mesh of detail.group.children) {
      mesh.material.userData.sun.value = FX.clouds ? l.sunThrough : 1
      if (ny) mesh.material.color.setScalar(1 - 0.5 * l.wet)
      mesh.material.emissive.setRGB(0.014, 0.012, 0.009).multiplyScalar(l.night * (physical?.relief ? 0.25 : 1))
    }
    const ru = realUniforms
    // Strict Mode can discard a memoized detail group. Bind only the mounted one.
    if (near) ru.uPool.value = detail.pools
    lightUniforms.uLand.value = physical?.relief ? detail.texture : null
    if (land) land.visible = gl.shadowMap.needsUpdate
    columns?.update(t, l)
    ru.uSunDirW.value.fromArray(l.sunDir)
    // A sky under an eighth covered casts too little shadow to be worth the noise in every pixel; the
    // reflections still show its clouds (the sky cube keeps them).
    ru.uCloudTh.value = FX.clouds && l.cover >= 0.12 ? l.cloudTh : 2
    ru.uCloudH.value = l.cloudH
    ru.uCloudShift.value.fromArray(l.cloudShift)
    ru.uCloudOpacity.value = l.cloudOpacity
    ru.uSnow.value = l.snow
    // Hold the sheen briefly after an observed shower ends. No history
    // is inferred on arrival or during a weather failure.
    if (city.id === 'mecca') {
      st.sheen = weather?.mecca?.current ? Math.max(l.wet, (st.sheen ?? 0) * Math.exp(-dt / 160)) : 0
    }
    ru.uWetness.value = FX.wet ? (st.sheen ?? l.wet) : 0
    ru.uWind.value.fromArray(l.wind)
    ru.uWindSpeed.value = l.windMs
    ru.uSsr.value = FX.ssr && !lite ? 1 : FX.ssr && physical?.harbour ? 0.75 : 0
    ru.uNightGain.value = 1
    ru.uWindowGain.value = style.windowGain
    ru.uStreetGain.value = style.streetGain

    if (physical) {
      lightUniforms.uSunIll.value.fromArray(l.sunLight).multiplyScalar(l.sunThrough)
      viewUniform.value = st.exposure
      if (physical.tower?.glow) {
        const { tint, power } = physical.tower.glow(cityClock[city.id].uDay.value, cityClock[city.id].uHour.value)
        lightUniforms.uTowerTint.value.fromArray(tint)
        lightUniforms.uTowerOn.value = power * l.night
      } else lightUniforms.uTowerOn.value = physical.tower ? towerPower.value * l.night : 0
      lightUniforms.uSpecMax.value = 5 / st.exposure
    }

    // The frame.
    gl.getDrawingBufferSize(buffer)
    pipeline.setSize(buffer.x, buffer.y)
    streets?.update((camera.projectionMatrix.elements[5] * buffer.y) / 2, gl.getPixelRatio(), l.night, FX.ssr && !lite)
    pipeline.jitter(camera)
    const beamAngle = t * Math.PI / 5 + 0.31
    const veil = near ? lensVeil(l, v, physical.veil) : 0
    pipeline.render(scene, camera, { buildings: [buildings, lights, towers, detail.group, streets?.group, land?.visible && land].filter(Boolean), ground: [ground, streets?.glow, columns?.lit && columns.mesh].filter(Boolean), late: [precip.current].filter(Boolean) }, {
      exposure: st.exposure * (style.exposure ?? 1) * (1 + ((style.dayExposure ?? 1) - 1) * (1 - l.night)) * (physical ? 1 : 1 + 0.21 * l.cover * (1 - l.night)),
      // By day a camera meters the frame itself (half its exposure here); after dark the incident reading
      // and its ceiling decide, so the night is not lifted to grey.
      // (New York's exposure is the incident reading alone: a frame meter prints every hour the same grey.)
      meter: physical ? 0 : 0.6 * (1 - l.night),
      // A grey day is printed grey, not lifted to a bright one: rain and fog metered darker.
      key: 0.2 * (1 - 0.35 * Math.max(l.rain, l.fog, l.snow * 0.5)) * (1 - (style.greyKey ?? 0) * Math.min(1, Math.max(0, (l.cover - 0.7) / 0.3))),
      exposureMax: NIGHT_EXPOSURE * 2 ** ((physical?.meter?.lamps ?? 0) * l.rain),
      // The grade: a print's contrast and colour, as the reference photographs have (docs/reference.md).
      balance: FX.grade ? (near ? lowSunBalance(style.balance, l.alt, physical.balance) : style.balance) : [1, 1, 1],
      saturation: FX.grade ? style.saturation : 1,
      contrast: FX.grade ? (near ? easedContrast(style.contrast, l) : style.contrast) : 1,
      lift: (near ? 0.012 : 0.009) * l.night + 0.06 * veil + (physical?.stray ?? 0) * (1 - l.night),
      bloom: (physical?.bloom ?? 0.035) + ((ny ? 0.065 : 0.05) + (style.rainGlow ?? 0) * Math.max(l.rain, l.fog)) * l.night + veil,
      sunE: l.sunE,
      sunDir: l.sunTrue,
      aerial: FX.aerial,
      sky: atmosphere.skyCube.texture,
      // Only with a sun to cast them.
      shafts: FX.shafts && l.sunLight[1] * l.sunThrough > 1,
      shadow: sl.shadow,
      sunL: l.sunLight.map((e) => e * l.sunThrough),
      sunDirW: l.sunDir,
      mieScat: l.mieScat,
      gtao: off.has('gtao') ? 0 : FX.gtao ? 0.6 : city.id !== 'new-york' && !lite ? 0.68 : 0,
      beacon: city.id === 'paris' && towerPower.value && l.night > 0
        ? [centre[0] + city.offset[0], centre[1] + city.offset[2], beamAngle, l.night]
        : null,
      glare: physical?.glare ?? 0,
      halo: physical?.halo && {
        light: halo.copy(lightUniforms.uTowerTint.value).multiplyScalar(lightUniforms.uTowerOn.value),
        at: [(physical.halo.at ?? physical.tower.at)[0] + city.offset[0], (physical.halo.at ?? physical.tower.at)[1] + city.offset[2], physical.halo.height, physical.halo.clear + physical.halo.rain * l.rain + physical.halo.fog * l.fog],
      },
      skyGain: near ? scene.environmentIntensity : 0,
      openSky: style.openSky,
      coastal: physical?.coast,
      weather: city.id !== 'new-york' ? l : null,
      clouds: FX.clouds,
      origin: city.offset,
      air: near ? [style.air[0] + physical.haze.fog * l.fog + physical.haze.rain * l.rain + clearNear(physical.haze, l.alt), style.air[1] + physical.haze.cover * l.cover] : style.air,
      skyLight: lightUniforms.uSkyIll.value,
      // (Tokyo's lens is framed on the bridges; its subject stands half as far again.)
      distance: physical?.haze?.from ?? v.distance,
      fog: l.fog,
      rain: l.rain,
      precipitation: Math.max(l.rain, l.snow) > 0.01,
    })
    // Light between buildings, once the shadow map it reads has the whole model in it.
    if (physical && !st.frames) {
      gpu.current.volume ??= new LightVolume(gl, { heights: detail.texture, ground: groundMap, city, lite, pool: detail.pools })
      gpu.current.volume.update(l.sunDir, sl.shadow.map?.depthTexture)
    }
    if (!gpu.current.ready) {
      gpu.current.ready = true
      performance.mark('schwe-frame')
      onReady?.(city.id)
    }
    // Obstruction lights' size by distance (as Maquette does).
    const u = lights.material.uniforms
    u.uPx.value = gl.getPixelRatio()
    u.uScale.value = (camera.projectionMatrix.elements[5] * size.height * u.uPx.value) / 2
  }, 1)

  return (
    <>
      <directionalLight ref={sun} castShadow shadow-mapSize={[lite ? 2048 : 4096, lite ? 2048 : 4096]} shadow-bias={-0.0004} shadow-normalBias={2.5} shadow-radius={1.5} />
      <primitive object={buildings} />
      <primitive object={towers} />
      <primitive object={detail.group} />
      <primitive object={lights} />
      {streets && <primitive object={streets.group} />}
      <primitive object={ground} />
      {streets && <primitive object={streets.glow} />}
      {columns && <primitive object={columns.mesh} />}
      {land && <primitive object={land} />}
      <group ref={precip} position={city.offset}>
        <Precip lens still={still || STILL} city={city} look={LOOK} count={lite ? 3500 : 9000} />
      </group>
    </>
  )
}
