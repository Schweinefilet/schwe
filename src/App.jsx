import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { CITIES, cityById } from './city/cities.js'
import Stage from './city/Stage.jsx'
import { preloadCity } from './city/real/RealCity.jsx'
import { fetchCities } from './content/cityWeather.js'
import { detectQuality } from './core/quality.js'
import CityPanel from './ui/CityPanel.jsx'

const REFRESH_MS = 10 * 60 * 1000
const STALE_MS = 40 * 60 * 1000 // a reading older than this is no longer "now": back to unread

// Dev: ?wx=rain|snow|fog|overcast|clear stands in for the selected city's reading, to look at each kind of
// weather on the model. Never in a build.
const FAKE = {
  rain: { code: 63, cloud: 100, mmPerHour: 4, visibilityM: 7000, windKmh: 22, windFromDeg: 250, tempC: 9, feelsC: 6 },
  snow: { code: 73, cloud: 100, mmPerHour: 0, snowCm: 0.6, visibilityM: 5000, windKmh: 10, windFromDeg: 20, tempC: -1, feelsC: -5 },
  fog: { code: 45, cloud: 100, mmPerHour: 0, visibilityM: 400, windKmh: 3, windFromDeg: 0, tempC: 6, feelsC: 5 },
  overcast: { code: 3, cloud: 100, mmPerHour: 0, visibilityM: 20000, windKmh: 12, windFromDeg: 200, tempC: 11, feelsC: 9 },
  clear: { code: 0, cloud: 0, mmPerHour: 0, visibilityM: 30000, windKmh: 8, windFromDeg: 300, tempC: 14, feelsC: 13 },
}
const params = new URLSearchParams(location.search)
const fake = import.meta.env.DEV ? FAKE[params.get('wx')] : null
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
// The three cities are drawn as photographs (src/city/real/); ?real=0 keeps them plaster models in the
// studio.
const REAL = params.get('real') !== '0'
const isReal = (id) => REAL && (id === 'new-york' || id === 'paris' || id === 'london')

// The city in the address (#london) or the first.
const fromHash = () => cityById(location.hash.slice(1))?.id ?? cityById(params.get('city'))?.id ?? CITIES[0].id

// Weather remains usable after a failed model download or WebGL initialization.
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) { this.props.onFailure(error) }
  render() { return this.state.failed ? null : this.props.children }
}

export default function App() {
  const [cityId, setCityId] = useState(fromHash)
  const [quality, setQuality] = useState(null)
  const [ready, setReady] = useState(false)
  const [weather, setWeather] = useState(null)
  const [status, setStatus] = useState('reading')
  const [selected, setSelected] = useState(fromHash)
  const [painted, setPainted] = useState(null)
  const [failed, setFailed] = useState(false)
  const noModel = failed || (quality && !quality.webgl)
  const fade = !noModel && (isReal(selected) || reducedMotion)
  const veiled = fade && (selected !== cityId || (isReal(cityId) && painted !== cityId))
  const readAt = useRef(0)

  useEffect(() => {
    detectQuality().then(setQuality)
  }, [])

  // The weather, now and every ten minutes. A failed refresh keeps the last reading while it is fresh.
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      let read = null
      try {
        read = await fetchCities(CITIES)
      } catch (err) {
        console.warn('[weather] unavailable:', err.message)
      }
      if (cancelled) return
      if (read && Object.values(read).some(Boolean)) {
        readAt.current = Date.now()
        setWeather(read)
        setStatus('read')
      } else {
        if (Date.now() - readAt.current > STALE_MS) setWeather(null)
        setStatus('failed')
      }
    }
    // A failed read is tried again after 20 s, then 60 s, before waiting for the next refresh.
    let retry = null
    const run = async (tries = 0) => {
      await load()
      if (cancelled || readAt.current > Date.now() - 5000 || tries >= 2) return
      retry = setTimeout(() => run(tries + 1), tries ? 60000 : 20000)
    }
    run()
    const timer = setInterval(run, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
      clearTimeout(retry)
    }
  }, [])

  // Start loading during the fade. A second choice cancels the pending switch.
  // Reveal a photograph only when the destination has actually drawn a frame.
  const select = useCallback((id) => {
    history.replaceState(null, '', `#${id}`)
    setSelected(id)
  }, [])

  useEffect(() => {
    if (selected === cityId) return
    if (!fade) {
      setCityId(selected)
      return
    }
    if (isReal(selected)) preloadCity(cityById(selected))
    const timer = setTimeout(() => {
      setPainted(null)
      setCityId(selected)
    }, reducedMotion ? 140 : 360)
    return () => clearTimeout(timer)
  }, [selected, cityId, fade])

  // Left and right step through the cities.
  useEffect(() => {
    const step = (by) => select(CITIES[(CITIES.findIndex((c) => c.id === selected) + by + CITIES.length) % CITIES.length].id)
    const onKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (document.querySelector('.wx-panel')) return
      step(e.key === 'ArrowRight' ? 1 : -1)
    }
    const onHash = () => setSelected(fromHash())
    // A swipe across the picture does the same (not one that starts on a control or in the panel).
    let down = null
    const onDown = (e) => (down = e.target.closest('button, a, .wx-panel') ? null : { x: e.clientX, y: e.clientY })
    const onUp = (e) => {
      if (!down) return
      const dx = e.clientX - down.x
      const dy = e.clientY - down.y
      down = null
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
      step(dx < 0 ? 1 : -1)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [selected, select])

  const onReady = useCallback((id) => {
    setReady(true)
    setPainted(id)
  }, [])
  const onTone = useCallback((tone) => (document.documentElement.dataset.tone = tone), [])

  const shown = fake ? { ...weather, [cityId]: { current: fake, hourly: null, daily: null, nowcast: null, air: null } } : weather
  return (
    <>
      {quality?.webgl && !failed && (
        <SceneBoundary onFailure={() => setFailed(true)}>
          <Stage cityId={cityId} real={isReal(cityId)} weather={shown} lite={quality.lite} still={reducedMotion} className={veiled && ready ? 'stage is-veiled' : 'stage'} onReady={onReady} onTone={onTone} />
        </SceneBoundary>
      )}
      {noModel && <p className="no-model">The city view is unavailable. You can still check the weather.</p>}
      {(ready || noModel) && <CityPanel cityId={cityId} selected={selected} onSelect={select} weather={shown} status={fake ? 'read' : status} />}
      {veiled && ready && <div className="switching" role="status">Loading {cityById(selected).name}…</div>}
      <div className={`loader${ready || noModel ? ' is-done' : ''}`} aria-hidden={ready || noModel}>
        <div>
          <div className="loader__name">schwe</div>
          <div className="loader__note">Loading {cityById(selected).name}…</div>
        </div>
      </div>
    </>
  )
}
