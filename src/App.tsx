import { useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { CalendarDays, Clock3, LayoutGrid, MapPin, Menu, X } from 'lucide-react'
import { hotelConfig } from './config'
import FloorPlanSvg from './FloorPlanSvg'
import { floorPlans as floors, type Floor } from './floorPlans'
import PublicCommunity from './PublicCommunity'

const schedule = [['12:00','学生集合','Student assembly'],['12:45','受付開始','Registration opens'],['13:00','イベント開始','Event starts'],['14:30','イベント終了','Event ends'],['15:00','片付け','Cleanup'],['16:00','振り返り','Review and reflection'],['16:30','学生解散','Student dismissal']]
const asset=(name:string)=>`${import.meta.env.BASE_URL}assets/${name}`

function App(){
 const [floor,setFloor]=useState<Floor>(1); const [menu,setMenu]=useState(false); const selected=floors[floor]
 const floorNumbers:Floor[]=[1,2,3,4]
 const prefersReducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
 const scrollTo=(id:string)=>{document.getElementById(id)?.scrollIntoView({behavior:prefersReducedMotion()?'auto':'smooth'});setMenu(false)}
 const moveFloorFocus=(event:ReactKeyboardEvent<HTMLButtonElement>,index:number)=>{
  let next=index
  if(event.key==='ArrowRight'||event.key==='ArrowDown') next=(index+1)%floorNumbers.length
  else if(event.key==='ArrowLeft'||event.key==='ArrowUp') next=(index-1+floorNumbers.length)%floorNumbers.length
  else if(event.key==='Home') next=0
  else if(event.key==='End') next=floorNumbers.length-1
  else return
  event.preventDefault()
  const nextFloor=floorNumbers[next]
  setFloor(nextFloor)
  document.getElementById(`floor-tab-${nextFloor}`)?.focus()
 }
 useEffect(() => {
  const closeMenu = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false) }
  document.addEventListener('keydown', closeMenu)
  return () => document.removeEventListener('keydown', closeMenu)
 }, [])
 return <div className="app-shell">
  <a className="skip-link" href="#main-content">本文へ移動 / Skip to content</a>
  <header className="site-header"><button className="brand" onClick={()=>scrollTo('home')} aria-label="NKKワンダーホテル ホーム"><span className="brand-mark"><img src={asset('nkk-sakura-fuji-emblem.png')} alt=""/></span><span><strong>NKK</strong><small>WONDER HOTEL</small></span></button><nav id="main-navigation" className={menu?'main-nav is-open':'main-nav'} aria-label="メインメニュー / Main menu"><button onClick={()=>scrollTo('event')}>イベント <small>Event</small></button><button onClick={()=>scrollTo('floors')}>校内案内 <small>Floor Guide</small></button><button onClick={()=>scrollTo('feedback')}>ご意見・ご感想 <small>Guest Comments</small></button></nav><button className="menu-button" onClick={()=>setMenu(!menu)} aria-label={menu?'メニューを閉じる / Close menu':'メニューを開く / Open menu'} aria-expanded={menu} aria-controls="main-navigation">{menu?<X/>:<Menu/>}</button></header>
  <main id="main-content">
   <section className="simple-hero" id="home"><div className="content-width hero-grid"><div><span className="eyebrow">ホテルご利用案内 · Hotel Guest Guide</span><h1>ようこそ<br/><em>NKKワンダーホテルへ</em><small>Welcome to NKK Wonder Hotel</small></h1><p>イベントのスケジュールと館内情報を、わかりやすくまとめてご案内します。<small>Find the event schedule and hotel floor information in one simple guide.</small></p><button className="primary-button" onClick={()=>scrollTo('event')}>イベント日程を見る <small>View schedule</small></button></div><img src={asset('nkk-sakura-fuji-emblem.png')} alt="桜と富士山が描かれたNKKワンダーホテルのロゴ / NKK Wonder Hotel logo"/></div></section>
   <section className="event-section content-width" id="event"><div className="section-heading"><span className="eyebrow">2027年2月15日（月） · Monday, 15 February 2027</span><h2>学生イベント <em>Student Event</em></h2><p>当日は受付から解散まで、7つの予定をご案内します。<small>Seven checkpoints guide the day from registration to dismissal.</small></p></div><div className="event-layout"><div><div className="event-meta"><CalendarDays/><div><span>開催日 / Date</span><b>2027年2月15日（月） <small>Monday, 15 February 2027</small></b></div></div><div className="event-meta warning"><MapPin/><div><span>会場（階・部屋） / Floor & room</span><b>フロントにてご確認ください <small>Please confirm with reception</small></b></div></div><button className="text-button" onClick={()=>scrollTo('floors')}>館内案内を確認する <span>View the floor guide →</span></button><details className="supplied-image"><summary>配布されたスケジュール画像を見る <small>View supplied timetable</small></summary><img src={asset('student-event-schedule.jpeg')} alt="2027年2月15日の学生イベントスケジュール / Student event timetable"/></details></div><div className="schedule-card"><div className="schedule-title"><span>当日のスケジュール / Timetable</span><Clock3/></div><ol>{schedule.map(([time,ja,en])=><li key={time}><time dateTime={`2027-02-15T${time}:00`}>{time}</time><span><b>{ja}</b><small>{en}</small></span></li>)}</ol></div></div></section>
   <section className="floor-section" id="floors"><div className="content-width"><div className="section-heading"><span className="eyebrow">校内フロアマップ · School Floor Plan</span><h2>目的地を見つける <em>Find your room</em></h2><p>階を選び、写真に基づく建物形状・廊下・設備を目印にしてください。<small>Choose a floor, select a room to highlight it, and use the corridor and facilities as landmarks.</small></p></div><div className="floor-tabs" role="tablist" aria-label="階を選択 / Select a floor">{floorNumbers.map((number,index)=><button key={number} id={`floor-tab-${number}`} role="tab" tabIndex={floor===number?0:-1} aria-selected={floor===number} aria-controls="selected-floor-panel" className={floor===number?'selected':''} onClick={()=>setFloor(number)} onKeyDown={event=>moveFloorFocus(event,index)}><b>{number}F</b><span>{floors[number].title}<small>{floors[number].summary}</small></span></button>)}</div><div className="selected-floor" id="selected-floor-panel" role="tabpanel" aria-labelledby={`floor-tab-${floor}`} tabIndex={0}><div className="floor-head"><div><span className="eyebrow">表示中 · Now viewing</span><h3>{floor}F <em>{selected.title} / {selected.en}</em></h3></div><div className="floor-badge" aria-hidden="true"><LayoutGrid/><span>{floor}F</span></div></div><div className="map-help"><MapPin aria-hidden="true"/><p><b>部屋を選択すると、図面上の場所が強調表示されます。</b><small>Select a room to highlight it. Use the zoom controls, then scroll or swipe to pan the plan.</small></p></div><FloorPlanSvg key={floor} floor={floor}/><details className="supplied-image floor-image"><summary>元の校内案内図を確認する <small>View the original floor plan</small></summary><img src={asset('floor-plan.jpeg')} alt="学校法人朝日学園の1階から4階までの校内案内図 / Asahi Gakuen school floor plan for floors 1 to 4"/></details></div></div></section>
   <PublicCommunity/>
  </main>
  <footer className="site-footer"><div><b>NKKワンダーホテル</b><small>NKK WONDER HOTEL</small></div><div className="footer-contact">{hotelConfig.contact.phone?<a href={`tel:${hotelConfig.contact.phone}`}>{hotelConfig.contact.phone}</a>:<span>電話番号は準備中です / Phone coming soon</span>}{hotelConfig.contact.email?<a href={`mailto:${hotelConfig.contact.email}`}>{hotelConfig.contact.email}</a>:<span>メールアドレスは準備中です / Email coming soon</span>}</div><span>© 2027 NKK Wonder Hotel</span></footer>
 </div>
}
export default App
