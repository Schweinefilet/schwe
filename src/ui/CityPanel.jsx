import { useCallback, useEffect, useRef, useState } from 'react'
import { CITIES } from '../city/cities.js'
import { describeWeather } from '../content/cityWeather.js'
import { localTimeString } from '../core/clock.js'
import WeatherPanel from './WeatherPanel.jsx'
import { round } from './weatherCharts.jsx'

// The whole interface, laid over the studio: the selected city's name, its local time and its weather in
// the corner; the city buttons; "Forecast", which opens every reading on frosted glass
// (WeatherPanel.jsx). The weather shown is the reading that lights the model (content/cityWeather.js).
// `status` is 'reading' until the first answer, then 'read' or 'failed': when a city's weather could not
// be read the model shows clear skies, and the corner says so.
export default function CityPanel({ cityId, selected, onSelect, weather, status }) {
  const city = CITIES.find((c) => c.id === cityId)
  const detail = weather?.[cityId] ?? null
  const [time, setTime] = useState(() => localTimeString(city))
  const [expanded, setExpanded] = useState(null)
  const open = Boolean(detail && expanded === cityId && cityId === selected)
  const more = useRef(null)
  const row = useRef(null)
  const placed = useRef(false)
  const wasOpen = useRef(false)

  useEffect(() => {
    const tick = () => setTime(localTimeString(city))
    tick()
    const timer = setInterval(tick, 15 * 1000)
    return () => clearInterval(timer)
  }, [city])

  useEffect(() => {
    if (wasOpen.current && !open) {
      setExpanded(null)
      more.current?.focus({ preventScroll: true })
    }
    wasOpen.current = open
  }, [open])
  // Seven names are wider than a phone: the row scrolls, and brings the chosen city to its middle.
  useEffect(() => {
    const nav = row.current
    const centre = (behavior) => {
      const item = nav.querySelector('[aria-current="true"]')
      if (item && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2, behavior })
    }
    centre(placed.current && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto')
    placed.current = true
    const turned = () => centre('auto')
    window.addEventListener('resize', turned)
    return () => window.removeEventListener('resize', turned)
  }, [selected])
  const close = useCallback(() => setExpanded(null), [])

  const cur = detail?.current
  const label = describeWeather(cur?.code)

  return (
    <div className={`city-type${open ? ' is-open' : ''}`}>
      <div className="wordmark">schwe</div>

      {open ? (
        <WeatherPanel city={city} time={time} label={label} tempC={cur?.tempC} detail={detail} onClose={close} />
      ) : (
        <>
          <div className="wx-corner" aria-live="polite" aria-atomic="true">
            {cur?.tempC != null && (
              <span className="wx-corner__deg" aria-label={`${round(cur.tempC)} degrees Celsius`}>
                {round(cur.tempC)}°<small>C</small>
              </span>
            )}
            <div>
              <h1 className="city-type__name">{city.name}</h1>
              <div className="city-type__meta meta">{time}{label && ` · ${label}`}</div>
              {!detail && <div className="wx-note meta">{status === 'reading' ? 'Reading the weather…' : 'Weather unavailable · showing clear skies'}</div>}
            </div>
          </div>
          {detail && (
            <button ref={more} type="button" className="wx-more" aria-haspopup="dialog" onClick={() => setExpanded(cityId)}>
              Forecast
              <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m4 13 6-6 6 6" />
              </svg>
            </button>
          )}
        </>
      )}

      <nav ref={row} className="cities" aria-label="Cities" inert={open}>
        {CITIES.map((c) => (
          <button key={c.id} type="button" className="cities__item" aria-current={c.id === selected} onClick={() => onSelect(c.id)}>
            {c.name}
          </button>
        ))}
      </nav>

      {/* On a phone the names alone: the line has to clear the cities under it. */}
      <p className={['tokyo', 'sydney', 'mecca', 'hong-kong'].includes(selected) ? `credit credit--${selected}` : 'credit'} inert={open}>
        ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap
        </a>
        <span className="credit__more"> contributors</span>,{' '}
        <a href="https://overturemaps.org" target="_blank" rel="noreferrer">
          Overture Maps
        </a>
        {selected === 'mecca' && (
          <>, <a href="/mecca-terrain.txt" target="_blank" rel="noreferrer">Copernicus DEM</a></>
        )}
        {selected === 'sydney' && (
          <>, <a href="https://data.nsw.gov.au/data/dataset/nsw-foundation-spatial-data-framework-elevation-and-depth-nsw-contours" target="_blank" rel="noreferrer" title="Relief adapted from © State of New South Wales (Spatial Services), CC BY">NSW Spatial Services</a></>
        )}
        {selected === 'hong-kong' && (
          <>, <a href="/hong-kong-data.txt" target="_blank" rel="noreferrer" title="Buildings and terrain: Lands Department, © The Government of the Hong Kong SAR, via the CSDI Portal and DATA.GOV.HK">HK Lands Department</a></>
        )}
        {selected === 'tokyo' && (
          <>
            ,{' '}
            <a href="https://www.mlit.go.jp/plateau/" target="_blank" rel="noreferrer" title="Building heights: 3D都市モデル（Project PLATEAU）（国土交通省）を加工して作成">
              PLATEAU
            </a>
          </>
        )}{' '}
        ·{' '}
        <a href="https://open-meteo.com" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>
      </p>
    </div>
  )
}
