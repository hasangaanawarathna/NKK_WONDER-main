import { useEffect, useMemo, useState } from 'react'
import { Copy, Search } from 'lucide-react'
import FloorPlanSvg from './FloorPlanSvg'
import { floorNumbers, hotelConfig } from './config'
import { floorPlans, type Floor } from './floorPlans'
import type { Language, Translation } from './i18n'

type Props = { language: Language; t: Translation; initialFloor?: Floor; initialRoom?: string }

export default function RoomFinder({ language, t, initialFloor = 1, initialRoom }: Props) {
  const [floor, setFloor] = useState<Floor>(initialFloor)
  const [room, setRoom] = useState(initialRoom ?? '')
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState(false)
  useEffect(() => { setFloor(initialFloor); setRoom(initialRoom ?? '') }, [initialFloor, initialRoom])
  const results = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    if (!needle) return []
    return floorNumbers.flatMap(number => floorPlans[number].spaces.filter(space => space.selectable && `${space.id} ${space.ja} ${space.en}`.toLocaleLowerCase().includes(needle)).map(space => ({ floor: number, ...space })))
  }, [query])
  const selectResult = (result: typeof results[number]) => { setFloor(result.floor); setRoom(result.id); setQuery('') }
  const currentUrl = `${hotelConfig.siteUrl}?section=rooms&floor=${floor}${room ? `&room=${encodeURIComponent(room)}` : ''}`
  const copyLink = async () => { try { await navigator.clipboard.writeText(currentUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800) } catch { window.prompt('Copy this link', currentUrl) } }
  return <section className="floor-section" id="rooms" aria-labelledby="rooms-title"><div className="content-width"><div className="section-heading"><span className="eyebrow">{t.rooms.label}</span><h2 id="rooms-title">{t.rooms.title}</h2><p>{t.rooms.intro}</p></div>
    <div className="room-search"><Search aria-hidden="true" /><label className="sr-only" htmlFor="room-search">{t.rooms.search}</label><input id="room-search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t.rooms.search} autoComplete="off" />{query && <div className="search-results" role="listbox">{results.length ? results.map(result => <button type="button" role="option" key={`${result.floor}-${result.id}`} onClick={() => selectResult(result)}><b>{result.ja}</b><span>{result.en} · {result.floor}F</span></button>) : <p>{t.rooms.noResults}</p>}</div>}</div>
    <div className="floor-tabs" role="tablist" aria-label="Floor selection">{floorNumbers.map(number => <button key={number} role="tab" aria-selected={floor === number} className={floor === number ? 'selected' : ''} onClick={() => { setFloor(number); setRoom('') }}><b>{number}F</b><span>{floorPlans[number].title}<small>{floorPlans[number].summary}</small></span></button>)}</div>
    <div className="selected-floor" role="tabpanel"><div className="floor-head"><div><span className="eyebrow">{t.rooms.floor} {floor}</span><h3>{floor}F <em>{floorPlans[floor].en}</em></h3></div><div className="floor-actions"><button type="button" className="icon-label-button" onClick={copyLink}><Copy aria-hidden="true" />{copied ? '✓' : t.rooms.directLink}</button></div></div>
      <FloorPlanSvg key={`${floor}-${room}-${language}`} floor={floor} language={language} initialRoom={room || undefined} onSelectedRoom={selected => setRoom(selected ?? '')} />
    </div>
    <details className="supplied-image floor-image"><summary>{t.rooms.original}</summary><img src={`${import.meta.env.BASE_URL}assets/floor-plan.jpeg`} alt="Original building floor plan" /></details>
  </div></section>
}
