import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { CalendarDays, Clock3, Home, MapPin, Menu, Navigation, Send, ShieldCheck, X } from 'lucide-react'
import GuestRegistration from './GuestRegistration'
import RegistrationCount from './RegistrationCount'
import VisitorStatus from './VisitorStatus'
import { hotelConfig } from './config'
import { translations, type Language } from './i18n'
import type { Floor } from './floorPlans'

const AdminDashboard = lazy(() => import('./AdminDashboard'))
const QrShare = lazy(() => import('./QrShare'))
const RoomFinder = lazy(() => import('./RoomFinder'))
const asset = (name: string) => import.meta.env.BASE_URL + 'assets/' + name
const destination = hotelConfig.venue.verifiedAddress || hotelConfig.venue.mapQuery
const countdown = (target: string) => {
  const seconds = Math.floor((new Date(target).getTime() - Date.now()) / 1000)
  if (seconds <= 0) return null
  return { days: Math.floor(seconds / 86400), hours: Math.floor(seconds % 86400 / 3600), minutes: Math.floor(seconds % 3600 / 60), seconds: seconds % 60 }
}

function App() {
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('nkk-language') === 'en' ? 'en' : 'ja')
  const [menu, setMenu] = useState(false)
  const [remaining, setRemaining] = useState(() => countdown(hotelConfig.event.startsAt))
  const [initialFloor, setInitialFloor] = useState<Floor>(1)
  const [initialRoom, setInitialRoom] = useState('')
  const [activeSection, setActiveSection] = useState('home')
  const t = translations[language]
  const isAdmin = window.location.pathname.replace(/\/+$/, '') === '/admin'
  const mapLinks = useMemo(() => ({
    venue: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(destination),
    station: 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(hotelConfig.venue.stationNameEn) + '&destination=' + encodeURIComponent(destination) + '&travelmode=walking',
    current: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destination) + '&travelmode=walking',
  }), [])
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    setMenu(false)
  }
  useEffect(() => { localStorage.setItem('nkk-language', language); document.documentElement.lang = language }, [language])
  useEffect(() => { const timer = window.setInterval(() => setRemaining(countdown(hotelConfig.event.startsAt)), 1000); return () => window.clearInterval(timer) }, [])
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const floor = Number(params.get('floor'))
    if ([1, 2, 3, 4].includes(floor)) setInitialFloor(floor as Floor)
    setInitialRoom(params.get('room') ?? '')
    const section = params.get('section')
    if (section) window.setTimeout(() => scrollTo(section === 'floors' ? 'rooms' : section), 120)
  }, [])
  useEffect(() => {
    const targets = ['home', 'rsvp', 'location', 'rooms'].map(id => document.getElementById(id)).filter((element): element is HTMLElement => Boolean(element))
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible) setActiveSection(visible.target.id)
    }, { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.4, 0.7] })
    targets.forEach(target => observer.observe(target))
    return () => observer.disconnect()
  }, [])
  const addCalendar = () => {
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NKK Wonder Hotel//Graduation Project//EN', 'BEGIN:VEVENT', 'UID:nkk-wonder-20270215@nkk-wonder.pages.dev', 'DTSTAMP:20260101T000000Z', 'DTSTART:20270215T034500Z', 'DTEND:20270215T060000Z', 'SUMMARY:' + hotelConfig.event.titleEn, 'LOCATION:' + hotelConfig.venue.nameJa, 'URL:' + hotelConfig.siteUrl, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' })); link.download = 'nkk-wonder-graduation-project.ics'; link.click(); URL.revokeObjectURL(link.href)
  }
  const copyAddress = async () => { const value = hotelConfig.venue.verifiedAddress || hotelConfig.venue.mapQuery; try { await navigator.clipboard.writeText(value) } catch { window.prompt('Copy venue', value) } }

  if (isAdmin) return <Suspense fallback={<main className="app-loading">Loading secure dashboard…</main>}><AdminDashboard language={language} setLanguage={setLanguage} /></Suspense>
  return <div className="app-shell">
    <a className="skip-link" href="#main-content">本文へ / Skip to content</a>
    <header className="site-header">
      <button className="brand" onClick={() => scrollTo('home')} aria-label="NKK Wonder Hotel home"><span className="brand-mark"><img src={asset('nkk-sakura-fuji-emblem.png')} alt="" /></span><span><strong>NKK</strong><small>WONDER HOTEL</small></span></button>
      <nav id="main-navigation" className={menu ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation"><button className={activeSection === 'home' ? 'active' : ''} onClick={() => scrollTo('home')}>{t.nav.home}</button><button className={activeSection === 'rsvp' ? 'active' : ''} onClick={() => scrollTo('rsvp')}>{t.nav.rsvp}</button><button className={activeSection === 'location' ? 'active' : ''} onClick={() => scrollTo('location')}>{t.nav.location}</button><button className={activeSection === 'rooms' ? 'active' : ''} onClick={() => scrollTo('rooms')}>{t.nav.rooms}</button></nav>
      <div className="header-actions"><div className="language-switch"><button onClick={() => setLanguage('ja')} className={language === 'ja' ? 'selected' : ''}>日本語</button><button onClick={() => setLanguage('en')} className={language === 'en' ? 'selected' : ''}>EN</button></div><a className="header-admin-link" href="/admin"><ShieldCheck />{t.nav.admin}</a><button className="menu-button" onClick={() => setMenu(!menu)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} aria-controls="main-navigation">{menu ? <X /> : <Menu />}</button></div>
    </header>
    <main id="main-content">
      <section className="welcome-section" id="home"><div className="content-width welcome-grid"><div><span className="eyebrow">{t.hero.eyebrow}</span><h1>{t.hero.welcome}<em>{t.hero.title}</em></h1><p>{t.hero.body}</p><div className="hero-buttons"><button className="primary-button" onClick={() => scrollTo('rsvp')}>{t.hero.register}</button><button className="ghost-button" onClick={() => scrollTo('location')}>{t.hero.directions}</button><button className="ghost-button" onClick={() => scrollTo('rooms')}>{t.hero.rooms}</button></div><RegistrationCount t={t} /></div><div className="hero-emblem"><img src={asset('nkk-sakura-fuji-emblem.png')} alt="NKK Wonder Hotel logo" /><span>NKK WONDER HOTEL</span></div></div></section>
      <section className="event-section" id="event" aria-labelledby="event-title"><div className="content-width"><div className="section-heading"><span className="eyebrow">{t.event.label}</span><h2 id="event-title">{language === 'ja' ? hotelConfig.event.titleJa : hotelConfig.event.titleEn}</h2></div><div className="event-grid"><article className="event-card"><CalendarDays /><div><span>{t.event.date}</span><b>{language === 'ja' ? '2027年2月15日（月）' : 'Monday, 15 February 2027'}</b></div></article><article className="event-card"><Clock3 /><div><span>{t.event.time}</span><b>12:45 PM <small>{t.event.jst}</small></b></div></article><article className="event-card"><MapPin /><div><span>{t.event.venue}</span><b>{language === 'ja' ? hotelConfig.venue.nameJa : hotelConfig.venue.nameEn}</b></div></article></div><div className="countdown-card"><div><span>{remaining ? t.event.countdown : t.event.ended}</span>{remaining && <strong><b>{remaining.days}<small>d</small></b><b>{String(remaining.hours).padStart(2, '0')}<small>h</small></b><b>{String(remaining.minutes).padStart(2, '0')}<small>m</small></b><b>{String(remaining.seconds).padStart(2, '0')}<small>s</small></b></strong>}</div><button className="secondary-button" onClick={addCalendar}><CalendarDays />{t.hero.calendar}</button></div></div></section>
      <Suspense fallback={<div className="component-loading">Loading invitation tools…</div>}><QrShare language={language} t={t} /></Suspense>
      <GuestRegistration language={language} t={t} onNavigate={scrollTo} />
      <section className="location-section" id="location" aria-labelledby="location-title"><div className="content-width location-grid"><div className="location-card"><span className="eyebrow">{t.location.label}</span><h2 id="location-title">{hotelConfig.venue.nameEn}</h2><p className="venue-ja">{hotelConfig.venue.nameJa}</p><dl><div><dt>{t.location.station}</dt><dd>{language === 'ja' ? hotelConfig.venue.stationNameJa : hotelConfig.venue.stationNameEn}</dd></div><div><dt>Address</dt><dd>{hotelConfig.venue.verifiedAddress || t.location.addressPending}</dd></div></dl><div className="location-actions"><a className="primary-button" href={mapLinks.venue} target="_blank" rel="noreferrer"><MapPin />{t.location.openMap}</a><a className="secondary-button" href={mapLinks.station} target="_blank" rel="noreferrer"><Navigation />{t.location.fromStation}</a><a className="secondary-button" href={mapLinks.current} target="_blank" rel="noreferrer"><Navigation />{t.location.fromCurrent}</a><button className="text-action" onClick={() => void copyAddress()}>{t.location.copyAddress}</button><a className="text-action" href={hotelConfig.venue.stationShareUrl} target="_blank" rel="noreferrer">{t.location.venueLink}</a></div><p className="location-notice">{t.location.locationNotice}</p></div><div className="location-logo"><img src={asset('nkk-logo.jpeg')} alt="NKK Wonder Hotel" /></div></div></section>
      <Suspense fallback={<div className="component-loading">Loading floor guide…</div>}><RoomFinder language={language} t={t} initialFloor={initialFloor} initialRoom={initialRoom} /></Suspense>
      <div className="content-width visitor-wrap"><VisitorStatus t={t} /></div>
    </main>
    <footer className="site-footer"><div><b>NKK WONDER HOTEL</b><small>{hotelConfig.event.titleEn}</small></div><a href="/admin">{t.nav.admin}</a><span>© 2027 NKK Wonder Hotel</span></footer>
    <nav className="bottom-nav" aria-label="Mobile navigation"><button className={activeSection === 'home' ? 'active' : ''} onClick={() => scrollTo('home')}><Home />{t.nav.home}</button><button className={activeSection === 'rsvp' ? 'active' : ''} onClick={() => scrollTo('rsvp')}><Send />{t.nav.rsvp}</button><button className={activeSection === 'location' ? 'active' : ''} onClick={() => scrollTo('location')}><MapPin />{t.nav.location}</button><button className={activeSection === 'rooms' ? 'active' : ''} onClick={() => scrollTo('rooms')}><Navigation />{t.nav.rooms}</button></nav>
  </div>
}

export default App
