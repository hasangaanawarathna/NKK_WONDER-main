import { useEffect, useState, type CSSProperties } from 'react'
import { Copy, Maximize2, X } from 'lucide-react'
import FloorPlanSvg from './FloorPlanSvg'
import { floorNumbers, hotelConfig } from './config'
import { floorPlans, type Floor } from './floorPlans'
import type { Language, Translation } from './i18n'

type Props = { language: Language; t: Translation; initialFloor?: Floor; initialRoom?: string }

const originalFloorPlanMarkers: Record<Floor, CSSProperties> = {
  1: { left: '7%', top: '30%', width: '20%', height: '44%' },
  2: { left: '29%', top: '30%', width: '21%', height: '44%' },
  3: { left: '53%', top: '30%', width: '21%', height: '44%' },
  4: { left: '76%', top: '30%', width: '19%', height: '44%' },
}

function OriginalFloorPlan({ floor, language, t }: { floor: Floor; language: Language; t: Translation }) {
  const [expanded, setExpanded] = useState(false)
  const source = `${import.meta.env.BASE_URL}assets/floor-plan.jpeg?floor=${floor}`
  const alt = `${floor}F ${t.rooms.original}`

  useEffect(() => {
    setExpanded(false)
  }, [floor])

  useEffect(() => {
    if (!expanded) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false) }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [expanded])

  const planImage = <div className="original-floor-plan-image"><img src={source} alt={alt} /><span className="original-floor-plan-marker" style={originalFloorPlanMarkers[floor]} aria-hidden="true">{floor}F</span></div>

  return <section className="original-floor-plan" aria-labelledby="original-floor-plan-title">
    <div className="original-floor-plan-heading"><h3 id="original-floor-plan-title">{t.rooms.original}</h3><span>{floor}F</span></div>
    <button type="button" className="original-floor-plan-trigger" onClick={() => setExpanded(true)} aria-label={`${alt} — ${language === 'ja' ? 'タップして拡大' : 'tap to enlarge'}`}>
      {planImage}
      <span className="original-floor-plan-enlarge"><Maximize2 aria-hidden="true" />{language === 'ja' ? 'タップして拡大' : 'Tap to enlarge'}</span>
    </button>
    {expanded && <div className="original-floor-plan-modal" role="dialog" aria-modal="true" aria-label={alt} onMouseDown={event => { if (event.currentTarget === event.target) setExpanded(false) }}>
      <button type="button" className="original-floor-plan-close" onClick={() => setExpanded(false)} aria-label={language === 'ja' ? '閉じる' : 'Close'}><X /></button>
      <div className="original-floor-plan-modal-content">{planImage}</div>
    </div>}
  </section>
}

export default function RoomFinder({ language, t, initialFloor = 1, initialRoom }: Props) {
  const [floor, setFloor] = useState<Floor>(initialFloor)
  const [room, setRoom] = useState(initialRoom ?? '')
  const [copied, setCopied] = useState(false)
  useEffect(() => { setFloor(initialFloor); setRoom(initialRoom ?? '') }, [initialFloor, initialRoom])
  const currentUrl = `${hotelConfig.siteUrl}?section=rooms&floor=${floor}${room ? `&room=${encodeURIComponent(room)}` : ''}`
  const copyLink = async () => { try { await navigator.clipboard.writeText(currentUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800) } catch { window.prompt('Copy this link', currentUrl) } }

  return <section className="floor-section" id="rooms" aria-labelledby="rooms-title"><div className="content-width"><div className="section-heading"><span className="eyebrow">{t.rooms.label}</span><h2 id="rooms-title">{t.rooms.title}</h2><p>{t.rooms.intro}</p></div>
    <div className="floor-tabs" role="tablist" aria-label="Floor selection">{floorNumbers.map(number => <button key={number} role="tab" aria-selected={floor === number} className={floor === number ? 'selected' : ''} onClick={() => { setFloor(number); setRoom('') }}><b>{number}F</b><span>{floorPlans[number].title}<small>{floorPlans[number].summary}</small></span></button>)}</div>
    <div className="selected-floor" role="tabpanel"><div className="floor-head"><div><span className="eyebrow">{t.rooms.floor} {floor}</span><h3>{floor}F <em>{floorPlans[floor].en}</em></h3></div><div className="floor-actions"><button type="button" className="icon-label-button" onClick={copyLink}><Copy aria-hidden="true" />{copied ? '✓' : t.rooms.directLink}</button></div></div>
      <FloorPlanSvg key={`${floor}-${room}-${language}`} floor={floor} language={language} initialRoom={room || undefined} onSelectedRoom={selected => setRoom(selected ?? '')} />
    </div>
    <OriginalFloorPlan floor={floor} language={language} t={t} />
  </div></section>
}
