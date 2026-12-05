import { useEffect, useId, useRef, useState } from 'react'
import { floorPlans, type Floor, type PlanCategory, type PlanDoor, type PlanSpace, type RestroomBlock, type StairBlock } from './floorPlans'

const categoryMeta: Record<PlanCategory, { ja: string; en: string; color: string }> = {
  classroom: { ja: '教室', en: 'Classroom', color: '#76508a' },
  staff: { ja: '教員室・事務室', en: 'Staff Room / Office', color: '#70a84f' },
  infirmary: { ja: '保健室', en: 'Infirmary', color: '#e99845' },
  lounge: { ja: 'ラウンジ', en: 'Lounge', color: '#f1d827' },
  hall: { ja: 'ホール', en: 'Hall', color: '#f2df86' },
  reception: { ja: '応接室', en: 'Reception Room', color: '#d6d8d3' },
  deck: { ja: 'ウッドデッキ', en: 'Wood Deck', color: '#865c39' },
  corridor: { ja: '廊下', en: 'Corridor', color: '#f2df86' },
  unverified: { ja: '名称不明', en: 'Label unclear', color: '#e5ad68' },
}

function SpaceLabel({ space }: { space: PlanSpace }) {
  if (!space.ja && !space.en) return null
  const vertical = space.category === 'corridor'
  return <text className={`plan-space-label${vertical ? ' is-vertical' : ''}`} x={space.labelX} y={space.labelY} textAnchor="middle" transform={vertical ? `rotate(90 ${space.labelX} ${space.labelY})` : undefined} aria-hidden="true">
    <tspan className={space.compact ? 'plan-label-ja is-compact' : 'plan-label-ja'} x={space.labelX}>{space.ja}</tspan>
    {space.en && <tspan className="plan-label-en" x={space.labelX} dy={space.category === 'classroom' ? 25 : 21}>{space.en}</tspan>}
  </text>
}

function DoorSymbol({ door }: { door: PlanDoor }) {
  const endY = door.swing === 'cw' ? door.width : -door.width
  const sweep = door.swing === 'cw' ? 1 : 0
  return <g className="plan-door" transform={`translate(${door.x} ${door.y}) rotate(${door.rotation})`} aria-hidden="true">
    <line className="plan-door-gap" x1="0" y1="0" x2={door.width} y2="0"/>
    {door.swing ? <><line className="plan-door-leaf" x1="0" y1="0" x2="0" y2={endY}/><path className="plan-door-arc" d={`M ${door.width} 0 A ${door.width} ${door.width} 0 0 ${sweep} 0 ${endY}`}/></> : <><line className="plan-door-jamb" x1="0" y1="-4" x2="0" y2="4"/><line className="plan-door-jamb" x1={door.width} y1="-4" x2={door.width} y2="4"/></>}
  </g>
}

function RestroomSymbol({ block, clipPrefix }: { block: RestroomBlock; clipPrefix: string }) {
  const clipId = `${clipPrefix}-${block.id}`
  const half = block.width / 2
  return <g className="plan-restroom" role="img" aria-label="男性・女性トイレ / Male and female toilets">
    <defs><clipPath id={clipId}><rect x={block.x} y={block.y} width={block.width} height={block.height} rx="3"/></clipPath></defs>
    <g clipPath={`url(#${clipId})`}><rect x={block.x} y={block.y} width={half} height={block.height} fill="#7bb7df"/><rect x={block.x + half} y={block.y} width={half} height={block.height} fill="#e8a9bd"/></g>
    <rect className="plan-facility-outline" x={block.x} y={block.y} width={block.width} height={block.height} rx="3"/>
    <line className="plan-restroom-divider" x1={block.x + half} y1={block.y + 5} x2={block.x + half} y2={block.y + block.height - 5}/>
    <g className="plan-person-icon plan-person-male" transform={`translate(${block.x + half * .5} ${block.y + block.height * .3})`} aria-hidden="true"><circle r="5"/><path d="M0 9 V30 M-10 16 H10 M0 30 L-8 45 M0 30 L8 45"/></g>
    <g className="plan-person-icon plan-person-female" transform={`translate(${block.x + half * 1.5} ${block.y + block.height * .3})`} aria-hidden="true"><circle r="5"/><path d="M0 9 L-11 33 H11 Z M0 33 V47 M-7 15 L-14 31 M7 15 L14 31"/></g>
    {block.showLabel && <text className="plan-facility-label" x={block.x + half} y={block.y + block.height - 10} textAnchor="middle" aria-hidden="true">トイレ / Toilets</text>}
  </g>
}

function LiftSymbol({ lift }: { lift: NonNullable<(typeof floorPlans)[Floor]['lift']> }) {
  return <g className="plan-lift" role="img" aria-label="エレベーター / Lift"><rect className="plan-facility-fill" x={lift.x} y={lift.y} width={lift.width} height={lift.height}/><rect className="plan-facility-outline" x={lift.x} y={lift.y} width={lift.width} height={lift.height}/><line className="plan-lift-door" x1={lift.x + lift.width / 2} y1={lift.y + 35} x2={lift.x + lift.width / 2} y2={lift.y + lift.height - 8}/><text className="plan-lift-label" x={lift.x + lift.width / 2} y={lift.y + 15} textAnchor="middle" aria-hidden="true"><tspan x={lift.x + lift.width / 2}>エレベーター</tspan><tspan x={lift.x + lift.width / 2} dy="13">LIFT</tspan></text></g>
}

function StairSymbol({ stairs }: { stairs: StairBlock }) {
  const steps = Array.from({ length: 8 }, (_, index) => index + 1)
  return <g className="plan-stairs" role="img" aria-label="階段 / Stairs"><rect className="plan-facility-fill" x={stairs.x} y={stairs.y} width={stairs.width} height={stairs.height}/><rect className="plan-facility-outline" x={stairs.x} y={stairs.y} width={stairs.width} height={stairs.height}/>{stairs.horizontal ? steps.map(step => <line key={step} x1={stairs.x + step * stairs.width / 9} y1={stairs.y + 5} x2={stairs.x + step * stairs.width / 9} y2={stairs.y + stairs.height - 5}/>) : steps.map(step => <line key={step} x1={stairs.x + 5} y1={stairs.y + step * stairs.height / 9} x2={stairs.x + stairs.width - 5} y2={stairs.y + step * stairs.height / 9}/>)}<line className="plan-stair-direction" x1={stairs.x + 10} y1={stairs.y + stairs.height - 10} x2={stairs.x + stairs.width - 10} y2={stairs.y + 10}/><polyline className="plan-stair-direction" points={`${stairs.x + stairs.width - 22},${stairs.y + 11} ${stairs.x + stairs.width - 10},${stairs.y + 10} ${stairs.x + stairs.width - 12},${stairs.y + 22}`}/><text className="plan-stair-label" x={stairs.x + stairs.width / 2} y={stairs.y + stairs.height - 8} textAnchor="middle" aria-hidden="true">階段 / Stairs</text></g>
}

type Props = { floor: Floor; language?: 'ja' | 'en'; initialRoom?: string; onSelectedRoom?: (room: string | null) => void }

export default function FloorPlanSvg({ floor, language = 'ja', initialRoom, onSelectedRoom }: Props) {
  const plan = floorPlans[floor]
  const rawId = useId().replace(/:/g, '')
  const viewportRef = useRef<HTMLDivElement>(null)
  const planRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    setSelectedId(initialRoom ?? null)
    setZoom(1)
    viewportRef.current?.scrollTo({ left: 0, top: 0 })
  }, [floor, initialRoom])

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(document.fullscreenElement === planRef.current)
    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [])

  useEffect(() => {
    if (!selectedId || !viewportRef.current) return
    const target = viewportRef.current.querySelector<SVGGElement>(`[data-plan-space="${selectedId}"]`)
    if (!target) return
    const frame = viewportRef.current.getBoundingClientRect()
    const box = target.getBoundingClientRect()
    viewportRef.current.scrollBy({ left: box.left - frame.left - frame.width / 2 + box.width / 2, top: box.top - frame.top - frame.height / 2 + box.height / 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [selectedId, zoom])

  useEffect(() => { onSelectedRoom?.(selectedId) }, [onSelectedRoom, selectedId])

  const selectable = plan.spaces.filter(space => space.selectable)
  const selected = selectable.find(space => space.id === selectedId)
  const categories = Array.from(new Set(plan.spaces.filter(space => space.category !== 'unverified').map(space => space.category)))
  const selectRoom = (id: string) => setSelectedId(current => current === id ? null : id)
  const setSafeZoom = (value: number) => setZoom(Math.max(1, Math.min(2.5, Number(value.toFixed(2)))))
  const reset = () => { setZoom(1); viewportRef.current?.scrollTo({ left: 0, top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  const toggleFullscreen = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await planRef.current?.requestFullscreen() } catch { /* Fullscreen is optional in embedded browsers. */ }
  }

  return <div className={`architectural-plan${fullscreen ? ' is-fullscreen' : ''}`} ref={planRef}>
    <div className="plan-toolbar" role="group" aria-label="Map zoom controls"><span><b>{floor}F</b> · {plan.summary}</span><div className="plan-zoom-controls"><button type="button" onClick={() => setSafeZoom(zoom - .25)} disabled={zoom <= 1} aria-label="Zoom out">−</button><button type="button" className="plan-zoom-reset" onClick={reset} aria-label={`Reset map zoom. Current zoom ${Math.round(zoom * 100)} percent`}>{Math.round(zoom * 100)}%</button><button type="button" onClick={() => setSafeZoom(zoom + .25)} disabled={zoom >= 2.5} aria-label="Zoom in">+</button><button type="button" className="plan-fullscreen" onClick={() => void toggleFullscreen()}>{fullscreen ? (language === 'ja' ? '閉じる' : 'Close') : (language === 'ja' ? '全画面' : 'Full screen')}</button></div></div>
    <div className={`plan-viewport${zoom > 1 ? ' is-zoomed' : ''}`} ref={viewportRef} tabIndex={0} role="region" aria-label={`${floor} floor plan. Use the zoom controls to enlarge the plan; vertical swipes continue page scrolling.`}>
      <svg className="svg-floor-plan" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid meet" role="group" aria-labelledby={`${rawId}-title ${rawId}-description`} style={{ width: `${zoom * 100}%`, minWidth: '100%' }}>
        <title id={`${rawId}-title`}>{floor}F {plan.title} / {plan.en}</title><desc id={`${rawId}-description`}>{plan.accessibleDescription}</desc>
        <path className="plan-building-fill" d={plan.outline}/>
        {plan.structures.map(item => <path key={item.id} className={`plan-structure is-${item.tone}`} d={item.d}/>)}
        {plan.spaces.map(space => { const interactive = Boolean(space.selectable); const active = selectedId === space.id; return <g key={space.id} data-plan-space={space.id} className={`plan-space plan-space-${space.category}${active ? ' is-selected' : ''}`} role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : undefined} aria-pressed={interactive ? active : undefined} aria-label={interactive ? `${space.ja}, ${space.en}` : undefined} onClick={interactive ? () => selectRoom(space.id) : undefined} onKeyDown={interactive ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectRoom(space.id) } if (event.key === 'Escape') setSelectedId(null) } : undefined}><path className="plan-space-outline" d={space.d}/><SpaceLabel space={space}/></g> })}
        {plan.restrooms.map(block => <RestroomSymbol key={block.id} block={block} clipPrefix={rawId}/>)}
        {plan.lift && <LiftSymbol lift={plan.lift}/>}{plan.stairs && <StairSymbol stairs={plan.stairs}/>} {plan.doors.map(door => <DoorSymbol key={door.id} door={door}/>)}
        {plan.entrance && <g className="plan-entrance" role="img" aria-label="入口 / Entrance"><line x1={plan.entrance.x - 28} y1={plan.entrance.y} x2={plan.entrance.x + 28} y2={plan.entrance.y}/><path d={`M${plan.entrance.x} ${plan.entrance.y + 38} V${plan.entrance.y + 8} M${plan.entrance.x - 8} ${plan.entrance.y + 18} L${plan.entrance.x} ${plan.entrance.y + 8} L${plan.entrance.x + 8} ${plan.entrance.y + 18}`}/><text x={plan.entrance.labelX} y={plan.entrance.labelY} textAnchor="middle">入口 / Entrance</text></g>}
      </svg>
    </div>
    <div className="plan-room-picker" role="group" aria-label="Select a room to highlight">{selectable.map(space => <button key={space.id} type="button" className={selectedId === space.id ? 'selected' : ''} aria-pressed={selectedId === space.id} onClick={() => selectRoom(space.id)}>{space.ja}<small>{space.en}</small></button>)}</div>
    {selected && <div className="plan-room-popup" role="status"><b>{selected.ja}</b><span>{selected.en}</span><button type="button" onClick={() => setSelectedId(null)}>{language === 'ja' ? '閉じる' : 'Close'}</button></div>}
    <p className="plan-selection-status" aria-live="polite">{selected ? <><b>{selected.ja}</b> · {selected.en} — 地図上で強調表示中 / highlighted on map</> : '部屋を選択すると地図上で強調表示されます。 / Select a room to highlight it on the map.'}</p>
    <div className="plan-legend" role="list" aria-label="Floor plan colour legend">{categories.map(category => <span role="listitem" key={category}><i style={{ background: categoryMeta[category].color }}/><b>{categoryMeta[category].ja}</b><small>{categoryMeta[category].en}</small></span>)}<span role="listitem"><i className="legend-restroom"/><b>トイレ</b><small>Toilets</small></span><span role="listitem"><i className="legend-facility"/><b>設備</b><small>Lift / stairs</small></span></div>
    <details className="plan-source-note"><summary>図面精度について <small>Reference clarity</small></summary><ul>{plan.notes.map(note => <li key={note}>{note}</li>)}</ul><p>These SVGs reproduce the supplied photograph as closely as its resolution allows. They are wayfinding diagrams, not measured architectural drawings.</p></details>
  </div>
}
