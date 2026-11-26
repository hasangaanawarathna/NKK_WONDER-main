import { useEffect, useState } from 'react'
import { Accessibility, Armchair, ArrowUpDown, BookOpenCheck, CalendarDays, Clock3, Footprints, GraduationCap, HeartPulse, LayoutGrid, MapPin, MessageSquareMore, Menu, UsersRound, X } from 'lucide-react'
import { hotelConfig } from './config'
import PublicCommunity from './PublicCommunity'

type Floor = 1 | 2 | 3 | 4
type SpaceKind = 'classroom' | 'service' | 'amenity' | 'circulation'
type SpaceIcon = 'classroom' | 'staff' | 'health' | 'lounge' | 'hall' | 'reception' | 'learning' | 'lift' | 'restroom' | 'stairs'
type MapSpace = {
  id: string
  label: string
  en: string
  kind: SpaceKind
  icon: SpaceIcon
  area: string
}
type FloorDetails = {
  title: string
  en: string
  summary: string
  spaces: MapSpace[]
}
const schedule = [['12:00','学生集合','Student assembly'],['12:45','受付開始','Registration opens'],['13:00','イベント開始','Event starts'],['14:30','イベント終了','Event ends'],['15:00','片付け','Cleanup'],['16:00','振り返り','Review and reflection'],['16:30','学生解散','Student dismissal']]
const floors: Record<Floor, FloorDetails> = {
  1:{title:'共用・管理フロア',en:'Shared facilities',summary:'受付・ラウンジ・保健室',spaces:[
    {id:'staff',label:'教員室・事務室',en:'Staff room & office',kind:'service',icon:'staff',area:'1 / 1 / 3 / 7'},
    {id:'infirmary',label:'保健室',en:'Infirmary',kind:'service',icon:'health',area:'3 / 1 / 5 / 5'},
    {id:'lounge',label:'ラウンジ',en:'Lounge',kind:'amenity',icon:'lounge',area:'5 / 1 / 9 / 5'},
    {id:'hall',label:'ホール',en:'Hall',kind:'amenity',icon:'hall',area:'5 / 5 / 9 / 7'},
    {id:'restrooms',label:'お手洗い',en:'Restrooms',kind:'service',icon:'restroom',area:'1 / 9 / 3 / 13'},
    {id:'lift',label:'エレベーター',en:'Lift',kind:'circulation',icon:'lift',area:'3 / 9 / 5 / 11'},
    {id:'stairs',label:'階段',en:'Stairs',kind:'circulation',icon:'stairs',area:'3 / 11 / 5 / 13'},
    {id:'reception',label:'応接室',en:'Reception room',kind:'service',icon:'reception',area:'5 / 9 / 9 / 13'},
  ]},
  2:{title:'教室フロア',en:'Classrooms',summary:'5教室 · Rooms 821–824B',spaces:[
    {id:'823',label:'823',en:'Classroom',kind:'classroom',icon:'classroom',area:'1 / 1 / 3 / 5'},
    {id:'822',label:'822',en:'Classroom',kind:'classroom',icon:'classroom',area:'3 / 1 / 5 / 5'},
    {id:'821',label:'821',en:'Classroom',kind:'classroom',icon:'classroom',area:'5 / 1 / 9 / 5'},
    {id:'824a',label:'824A',en:'Classroom',kind:'classroom',icon:'classroom',area:'1 / 7 / 3 / 10'},
    {id:'824b',label:'824B',en:'Classroom',kind:'classroom',icon:'classroom',area:'3 / 7 / 5 / 10'},
    {id:'restrooms',label:'お手洗い',en:'Restrooms',kind:'service',icon:'restroom',area:'5 / 7 / 7 / 10'},
    {id:'lift',label:'エレベーター',en:'Lift',kind:'circulation',icon:'lift',area:'7 / 7 / 9 / 10'},
    {id:'stairs',label:'階段',en:'Stairs',kind:'circulation',icon:'stairs',area:'5 / 10 / 9 / 13'},
  ]},
  3:{title:'教室フロア',en:'Classrooms',summary:'4教室 · Rooms 831–834',spaces:[
    {id:'833',label:'833',en:'Classroom',kind:'classroom',icon:'classroom',area:'1 / 1 / 3 / 5'},
    {id:'832',label:'832',en:'Classroom',kind:'classroom',icon:'classroom',area:'3 / 1 / 5 / 5'},
    {id:'831',label:'831',en:'Classroom',kind:'classroom',icon:'classroom',area:'5 / 1 / 9 / 5'},
    {id:'834',label:'834',en:'Classroom',kind:'classroom',icon:'classroom',area:'1 / 7 / 5 / 10'},
    {id:'restrooms',label:'お手洗い',en:'Restrooms',kind:'service',icon:'restroom',area:'5 / 7 / 7 / 10'},
    {id:'lift',label:'エレベーター',en:'Lift',kind:'circulation',icon:'lift',area:'7 / 7 / 9 / 10'},
    {id:'stairs',label:'階段',en:'Stairs',kind:'circulation',icon:'stairs',area:'5 / 10 / 9 / 13'},
  ]},
  4:{title:'教室フロア',en:'Classrooms',summary:'3教室 · Rooms 841–843',spaces:[
    {id:'843',label:'843',en:'Classroom',kind:'classroom',icon:'classroom',area:'1 / 1 / 3 / 5'},
    {id:'842',label:'842',en:'Classroom',kind:'classroom',icon:'classroom',area:'3 / 1 / 5 / 5'},
    {id:'841',label:'841',en:'Classroom',kind:'classroom',icon:'classroom',area:'5 / 1 / 9 / 5'},
    {id:'learning',label:'ラーニングルーム',en:'Learning room',kind:'amenity',icon:'learning',area:'1 / 7 / 5 / 13'},
    {id:'restrooms',label:'お手洗い',en:'Restrooms',kind:'service',icon:'restroom',area:'5 / 7 / 7 / 10'},
    {id:'lift',label:'エレベーター',en:'Lift',kind:'circulation',icon:'lift',area:'7 / 7 / 9 / 10'},
    {id:'stairs',label:'階段',en:'Stairs',kind:'circulation',icon:'stairs',area:'5 / 10 / 9 / 13'},
  ]},
}
const asset=(name:string)=>`${import.meta.env.BASE_URL}assets/${name}`

function MapSpaceIcon({icon}:{icon:SpaceIcon}){
 if(icon==='classroom') return <GraduationCap aria-hidden="true"/>
 if(icon==='staff') return <UsersRound aria-hidden="true"/>
 if(icon==='health') return <HeartPulse aria-hidden="true"/>
 if(icon==='lounge') return <Armchair aria-hidden="true"/>
 if(icon==='hall') return <UsersRound aria-hidden="true"/>
 if(icon==='reception') return <MessageSquareMore aria-hidden="true"/>
 if(icon==='learning') return <BookOpenCheck aria-hidden="true"/>
 if(icon==='lift') return <ArrowUpDown aria-hidden="true"/>
 if(icon==='restroom') return <Accessibility aria-hidden="true"/>
 return <Footprints aria-hidden="true"/>
}

function App(){
 const [floor,setFloor]=useState<Floor>(1); const [menu,setMenu]=useState(false); const selected=floors[floor]
 const scrollTo=(id:string)=>{document.getElementById(id)?.scrollIntoView({behavior:'smooth'});setMenu(false)}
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
   <section className="floor-section" id="floors"><div className="content-width"><div className="section-heading"><span className="eyebrow">校内フロアマップ · School Floor Plan</span><h2>目的地を見つける <em>Find your room</em></h2><p>階を選び、黄色の廊下と設備アイコンを目印にしてください。<small>Choose a floor, find your room number, then use the yellow corridor and facility icons as landmarks.</small></p></div><div className="floor-tabs" role="tablist" aria-label="階を選択 / Select a floor">{([1,2,3,4] as Floor[]).map(number=><button key={number} id={`floor-tab-${number}`} role="tab" aria-selected={floor===number} aria-controls="selected-floor-panel" className={floor===number?'selected':''} onClick={()=>setFloor(number)}><b>{number}F</b><span>{floors[number].title}<small>{floors[number].summary}</small></span></button>)}</div><div className="selected-floor" id="selected-floor-panel" role="tabpanel" aria-labelledby={`floor-tab-${floor}`} tabIndex={0}><div className="floor-head"><div><span className="eyebrow">表示中 · Now viewing</span><h3>{floor}F <em>{selected.title} / {selected.en}</em></h3></div><div className="floor-badge" aria-hidden="true"><LayoutGrid/><span>{floor}F</span></div></div><div className="map-help"><MapPin aria-hidden="true"/><p><b>部屋番号を探して、黄色の廊下を進んでください。</b><small>Find your room number and follow the yellow corridor. Swipe the map sideways on a phone.</small></p></div><div className="floor-map-scroll" tabIndex={0} aria-label={`${floor}階の地図。スマートフォンでは横にスクロールできます。 / Floor ${floor} map. Scroll horizontally on a phone.`}><div className={`floor-map floor-map-${floor}`} role="img" aria-label={`${floor}階、${selected.summary}`}><div className="map-corridor" aria-hidden="true"><span>廊下 <small>Corridor</small></span></div>{floor===1&&<div className="you-are-here"><MapPin aria-hidden="true"/><span>現在地<small>You are here</small></span></div>}{selected.spaces.map(space=><div className={`map-space map-space-${space.kind}`} style={{gridArea:space.area}} key={space.id}><MapSpaceIcon icon={space.icon}/><span><b>{space.label}</b><small>{space.en}</small></span></div>)}</div></div><div className="map-legend" aria-label="地図の凡例 / Map legend"><span><i className="legend-classroom"/>教室 <small>Classroom</small></span><span><i className="legend-service"/>設備 <small>Facility</small></span><span><i className="legend-amenity"/>共用室 <small>Shared room</small></span><span><i className="legend-route"/>廊下 <small>Corridor</small></span></div><details className="supplied-image floor-image"><summary>元の校内案内図を確認する <small>View the original floor plan</small></summary><img src={asset('floor-plan.jpeg')} alt="学校法人朝日学園の1階から4階までの校内案内図 / Asahi Gakuen school floor plan for floors 1 to 4"/></details></div></div></section>
   <PublicCommunity/>
  </main>
  <footer className="site-footer"><div><b>NKKワンダーホテル</b><small>NKK WONDER HOTEL</small></div><div className="footer-contact">{hotelConfig.contact.phone?<a href={`tel:${hotelConfig.contact.phone}`}>{hotelConfig.contact.phone}</a>:<span>電話番号は準備中です / Phone coming soon</span>}{hotelConfig.contact.email?<a href={`mailto:${hotelConfig.contact.email}`}>{hotelConfig.contact.email}</a>:<span>メールアドレスは準備中です / Email coming soon</span>}</div><span>© 2027 NKK Wonder Hotel</span></footer>
 </div>
}
export default App
