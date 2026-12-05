import { FormEvent, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Bell, Check, ChevronLeft, ChevronRight, ClipboardList, Copy, Download, FileSpreadsheet, LayoutDashboard, LogOut, Menu, MessageSquareText, Printer, QrCode, Search, Settings, ShieldCheck, Soup, Trash2, Users, X } from 'lucide-react'
import { supabase, supabaseConfigured } from './lib/supabase'
import { translations, type Language } from './i18n'

type ReviewStatus = 'new' | 'under_review' | 'completed'
type View = 'overview' | 'registrations' | 'attending' | 'absent' | 'allergies' | 'comments' | 'qr' | 'reports' | 'settings'
type Registration = {
  id: string; guest_code: string; guest_name: string; attendance_status: 'attending' | 'not_attending'; food_allergies: string[];
  other_allergies: string | null; comments: string | null; language: Language; created_at: string; updated_at: string;
  review_status: ReviewStatus; internal_notes: string | null; is_comment_read: boolean; allergy_reviewed_at: string | null;
}
type Props = { language: Language; setLanguage: (language: Language) => void }
type AdminText = (typeof translations)[Language]['admin']
type RegistrationStatistics = { total_registered: number; total_attending: number; total_not_attending: number; guests_with_allergies: number; guests_with_comments: number }

const pageSize = 12
const formatDate = (value: string, language: Language) => new Intl.DateTimeFormat(language === 'ja' ? 'ja-JP' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tokyo' }).format(new Date(value))
const hasAllergy = (row: Registration) => row.attendance_status === 'attending' && (row.food_allergies.some(item => item !== 'none') || Boolean(row.other_allergies?.trim()))
const safeCell = (value: unknown) => {
  const source = String(value ?? '').replace(/\r?\n/g, ' ')
  const clean = /^[=+\-@]/.test(source) ? "'" + source : source
  return '"' + clean.replace(/"/g, '""') + '"'
}
const download = (body: string, filename: string, type = 'text/csv;charset=utf-8') => {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const link = document.createElement('a')
  link.href = url; link.download = filename; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 250)
}
const statusText = (status: ReviewStatus, t: AdminText) => status === 'new' ? t.new : status === 'under_review' ? t.underReview : t.completed
const copyGuestCode = async (value: string) => { try { await navigator.clipboard.writeText(value) } catch { window.prompt('Copy Guest ID', value) } }

export default function AdminDashboard({ language, setLanguage }: Props) {
  const t = translations[language]
  const [sessionReady, setSessionReady] = useState(false)
  const [authorised, setAuthorised] = useState(false)
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  const [rows, setRows] = useState<Registration[]>([])
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState<View>('overview')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [attendance, setAttendance] = useState<'all' | Registration['attendance_status']>('all')
  const [allergyOnly, setAllergyOnly] = useState(false)
  const [commentsOnly, setCommentsOnly] = useState(false)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [sort, setSort] = useState<'created_at' | 'guest_name'>('created_at')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<Registration | null>(null)
  const [activeTabs, setActiveTabs] = useState<number | null>(null)
  const [statistics, setStatistics] = useState<RegistrationStatistics | null>(null)

  const checkAuthorisation = async () => {
    if (!supabase) { setSessionReady(true); return }
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setAuthorised(false); setSessionReady(true); return }
    const { data, error } = await supabase.rpc('is_event_admin')
    setAuthorised(!error && data === true)
    setSessionReady(true)
  }
  const loadRows = async () => {
    if (!supabase || !authorised) return
    setLoading(true)
    const { data, error } = await supabase.from('guest_registrations').select('id, guest_code, guest_name, attendance_status, food_allergies, other_allergies, comments, language, created_at, updated_at, review_status, internal_notes, is_comment_read, allergy_reviewed_at').order('created_at', { ascending: false })
    if (!error) setRows((data ?? []) as Registration[])
    setLoading(false)
  }
  const loadActiveTabs = async () => {
    if (!supabase || !authorised) return
    const { data } = await supabase.rpc('online_visitor_count')
    if (typeof data === 'number') setActiveTabs(data)
  }
  const loadStatistics = async () => {
    if (!supabase || !authorised) return
    const { data, error } = await supabase.rpc('admin_registration_statistics')
    if (!error && data && typeof data[0]?.total_registered === 'number') setStatistics(data[0] as RegistrationStatistics)
  }
  useEffect(() => {
    let mounted = true
    const requireFreshLogin = async () => {
      // Do not restore an earlier administrator session when /admin is opened.
      // A password is required for every new administrator visit.
      await supabase?.auth.signOut({ scope: 'local' })
      if (mounted) { setAuthorised(false); setSessionReady(true) }
    }
    const clearLocalSessionOnExit = () => { void supabase?.auth.signOut({ scope: 'local' }) }
    void requireFreshLogin()
    window.addEventListener('pagehide', clearLocalSessionOnExit)
    return () => { mounted = false; window.removeEventListener('pagehide', clearLocalSessionOnExit) }
  }, [])
  useEffect(() => { void loadRows(); void loadActiveTabs(); void loadStatistics() }, [authorised])
  useEffect(() => {
    if (!authorised) return
    const timer = window.setInterval(() => { void loadActiveTabs(); void loadStatistics() }, 30_000)
    return () => window.clearInterval(timer)
  }, [authorised])
  useEffect(() => {
    if (!supabase || !authorised) return
    const client = supabase
    const channel = client.channel('admin-registration-statistics')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'guest_registrations' }, () => { void loadRows(); void loadStatistics() })
      .subscribe()
    return () => { void client.removeChannel(channel) }
  }, [authorised])

  const signIn = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase || signingIn) return
    setSigningIn(true); setAuthError('')
    const { data, error } = await supabase.functions.invoke('admin-login', { body: { username, password } })
    const session = data?.session
    if (error || !session?.access_token || !session?.refresh_token) {
      setAuthError(error?.message?.includes('429') ? t.admin.rateLimited : t.admin.invalidLogin)
      setSigningIn(false)
      return
    }
    const { error: sessionError } = await supabase.auth.setSession(session)
    setPassword(''); setSigningIn(false)
    if (sessionError) { setAuthError(t.admin.invalidLogin); return }
    await checkAuthorisation()
  }
  const signOut = async () => {
    await supabase?.auth.signOut()
    setAuthorised(false); setRows([]); setView('overview'); setSessionReady(true)
  }
  const leaveAdmin = async () => {
    await signOut()
    window.location.assign('/')
  }
  const updateRow = async (row: Registration, updates: Partial<Registration>) => {
    if (!supabase) return
    const { error } = await supabase.from('guest_registrations').update(updates).eq('id', row.id)
    if (!error) { await loadRows(); await loadStatistics() }
  }
  const saveEdit = async () => {
    if (!editing) return
    await updateRow(editing, {
      guest_name: editing.guest_name.trim(), attendance_status: editing.attendance_status,
      food_allergies: editing.attendance_status === 'attending' ? editing.food_allergies : [],
      other_allergies: editing.attendance_status === 'attending' ? editing.other_allergies?.trim() || null : null,
      comments: editing.comments?.trim() || null, review_status: editing.review_status,
      internal_notes: editing.internal_notes?.trim() || null, is_comment_read: editing.comments ? editing.is_comment_read : true,
    })
    setEditing(null)
  }
  const remove = async (id: string) => {
    if (!supabase || !window.confirm(t.admin.deleteConfirm)) return
    const { error } = await supabase.from('guest_registrations').delete().eq('id', id)
    if (!error) { await loadRows(); await loadStatistics() }
  }
  const exportCsv = (source: Registration[], kitchen = false) => {
    const headers = kitchen ? ['Guest ID', 'Guest name', 'Allergies', 'Other food allergies or dietary requirements', 'Special requests'] : ['Guest ID', 'Guest name', 'Attendance', 'Food allergies', 'Other food allergies or dietary requirements', 'Comments', 'Review status', 'Registered at']
    const data = source.map(row => kitchen
      ? [row.guest_code, row.guest_name, row.food_allergies.filter(item => item !== 'none').join(', '), row.other_allergies, row.comments]
      : [row.guest_code, row.guest_name, row.attendance_status, row.food_allergies.join(', '), row.other_allergies, row.comments, row.review_status, formatDate(row.created_at, language)])
    download('\ufeff' + [headers, ...data].map(line => line.map(safeCell).join(',')).join('\r\n'), kitchen ? 'nkk-kitchen-allergies.csv' : 'nkk-registrations.csv')
  }
  const exportExcel = (source: Registration[]) => {
    const xml = [['Guest ID', 'Guest name', 'Attendance', 'Food allergies', 'Other food allergies or dietary requirements', 'Comments', 'Review status', 'Registered at'], ...source.map(row => [row.guest_code, row.guest_name, row.attendance_status, row.food_allergies.join(', '), row.other_allergies ?? '', row.comments ?? '', row.review_status, formatDate(row.created_at, language)])]
      .map(line => '<Row>' + line.map(value => '<Cell><Data ss:Type="String">' + String(/^[=+\-@]/.test(String(value)) ? "'" + value : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</Data></Cell>').join('') + '</Row>').join('')
    download('<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Registrations"><Table>' + xml + '</Table></Worksheet></Workbook>', 'nkk-registrations.xls', 'application/vnd.ms-excel')
  }

  const filtered = useMemo(() => rows.filter(row =>
    (!query || row.guest_name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) || row.guest_code.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
    && (attendance === 'all' || row.attendance_status === attendance)
    && (!allergyOnly || hasAllergy(row)) && (!commentsOnly || Boolean(row.comments))
    && (!unreadOnly || (Boolean(row.comments) && !row.is_comment_read))
  ).sort((a, b) => sort === 'guest_name' ? a.guest_name.localeCompare(b.guest_name, language === 'ja' ? 'ja' : 'en') : b.created_at.localeCompare(a.created_at)), [rows, query, attendance, allergyOnly, commentsOnly, unreadOnly, sort, language])
  const visibleRows = useMemo(() => view === 'attending' ? filtered.filter(row => row.attendance_status === 'attending') : view === 'absent' ? filtered.filter(row => row.attendance_status === 'not_attending') : view === 'allergies' ? filtered.filter(hasAllergy) : view === 'comments' ? filtered.filter(row => Boolean(row.comments)) : filtered, [filtered, view])
  const currentRows = visibleRows.slice(page * pageSize, page * pageSize + pageSize)
  const localCounts = useMemo(() => ({ total: rows.length, attending: rows.filter(row => row.attendance_status === 'attending').length, absent: rows.filter(row => row.attendance_status === 'not_attending').length, allergies: rows.filter(hasAllergy).length, comments: rows.filter(row => row.comments).length, unread: rows.filter(row => row.comments && !row.is_comment_read).length }), [rows])
  const counts = useMemo(() => statistics ? { total: statistics.total_registered, attending: statistics.total_attending, absent: statistics.total_not_attending, allergies: statistics.guests_with_allergies, comments: statistics.guests_with_comments, unread: localCounts.unread } : localCounts, [statistics, localCounts])
  const notifications = useMemo(() => rows.filter(row => (row.comments && !row.is_comment_read) || (hasAllergy(row) && !row.allergy_reviewed_at) || row.review_status === 'new').slice(0, 8), [rows])
  const otherAllergyLabel = t.rsvp.otherAllergies
  const allergyBreakdown = useMemo(() => {
    const totals = new Map<string, number>()
    rows.filter(hasAllergy).forEach(row => {
      row.food_allergies.filter(item => item !== 'none').forEach(item => totals.set(item, (totals.get(item) ?? 0) + 1))
      if (row.other_allergies?.trim()) totals.set(otherAllergyLabel, (totals.get(otherAllergyLabel) ?? 0) + 1)
    })
    return Array.from(totals.entries()).sort((a, b) => b[1] - a[1])
  }, [rows, otherAllergyLabel])
  const ratio = counts.total ? Math.round(counts.attending / counts.total * 100) : 0
  const setSection = (section: View) => { setView(section); setPage(0); setDrawerOpen(false) }
  useEffect(() => setPage(0), [query, attendance, allergyOnly, commentsOnly, unreadOnly, sort, view])
  const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: t.admin.overview, icon: LayoutDashboard }, { id: 'registrations', label: t.admin.registrations, icon: ClipboardList },
    { id: 'attending', label: t.admin.attendingGuests, icon: Users }, { id: 'absent', label: t.admin.notAttending, icon: Users },
    { id: 'allergies', label: t.admin.allergyManagement, icon: Soup }, { id: 'comments', label: t.admin.comments, icon: MessageSquareText },
    { id: 'qr', label: t.admin.qrManagement, icon: QrCode }, { id: 'reports', label: t.admin.reports, icon: FileSpreadsheet }, { id: 'settings', label: t.admin.settings, icon: Settings },
  ]

  if (!supabaseConfigured) return <main className="admin-login-page"><p className="form-message error">Supabase must be configured before administrator access is available.</p></main>
  if (!sessionReady) return <main className="admin-login-page"><p>{t.admin.loading}</p></main>
  if (!authorised) return <AdminLogin t={t.admin} language={language} setLanguage={setLanguage} username={username} setUsername={setUsername} password={password} setPassword={setPassword} showPassword={showPassword} setShowPassword={setShowPassword} error={authError} signingIn={signingIn} onSubmit={signIn} />

  return <main className="admin-app">
    <aside className={drawerOpen ? 'admin-sidebar is-open' : 'admin-sidebar'}>
      <a className="admin-brand" href="/" onClick={event => { event.preventDefault(); void leaveAdmin() }}><img src={import.meta.env.BASE_URL + 'assets/nkk-sakura-fuji-emblem.png'} alt="" /><span>NKK <small>WONDER HOTEL</small></span></a>
      <nav>{navItems.map(item => { const Icon = item.icon; return <button key={item.id} className={view === item.id ? 'active' : ''} onClick={() => setSection(item.id)}><Icon />{item.label}</button> })}</nav>
      <button className="sidebar-logout" onClick={() => void signOut()}><LogOut />{t.admin.logout}</button>
    </aside>
    {drawerOpen && <button className="drawer-backdrop" aria-label={t.admin.close} onClick={() => setDrawerOpen(false)} />}
    <section className="admin-main">
      <header className="admin-topbar">
        <button className="admin-menu-button" aria-label="Menu" onClick={() => setDrawerOpen(true)}><Menu /></button>
        <div><span>{t.admin.administrator}</span><h1>{navItems.find(item => item.id === view)?.label}</h1></div>
        <div className="admin-top-actions">
          <LanguageSwitch language={language} setLanguage={setLanguage} />
          <div className="notification-wrap"><button className="notification-button" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-expanded={notificationsOpen}><Bell /><b>{notifications.length}</b></button>{notificationsOpen && <div className="notification-panel"><strong>{t.admin.notification}</strong>{notifications.length ? notifications.map(row => <button key={row.id} onClick={() => { setSection(row.comments ? 'comments' : hasAllergy(row) ? 'allergies' : 'registrations'); setNotificationsOpen(false) }}><span>{row.guest_name}</span><small>{row.comments && !row.is_comment_read ? t.admin.comment : hasAllergy(row) && !row.allergy_reviewed_at ? t.admin.allergy : t.admin.registration}</small></button>) : <p>{t.admin.noNotifications}</p>}</div>}</div>
          <button className="admin-logout-button" onClick={() => void signOut()}><LogOut /><span>{t.admin.logout}</span></button>
        </div>
      </header>
      <div className="admin-page">
        {view === 'overview' && <Overview t={t.admin} counts={counts} activeTabs={activeTabs} ratio={ratio} allergyBreakdown={allergyBreakdown} latest={rows.slice(0, 5)} language={language} onSection={setSection} />}
        {(['registrations', 'attending', 'absent'] as View[]).includes(view) && <RegistrationManager t={t.admin} language={language} loading={loading} rows={currentRows} total={visibleRows.length} page={page} onPage={setPage} query={query} setQuery={setQuery} attendance={attendance} setAttendance={setAttendance} allergyOnly={allergyOnly} setAllergyOnly={setAllergyOnly} commentsOnly={commentsOnly} setCommentsOnly={setCommentsOnly} sort={sort} setSort={setSort} onRefresh={() => { void loadRows(); void loadStatistics() }} onEdit={setEditing} onDelete={remove} onCsv={() => exportCsv(visibleRows)} onExcel={() => exportExcel(visibleRows)} />}
        {view === 'comments' && <CommentsManager t={t.admin} language={language} rows={currentRows} total={visibleRows.length} page={page} onPage={setPage} query={query} setQuery={setQuery} unreadOnly={unreadOnly} setUnreadOnly={setUnreadOnly} attendance={attendance} setAttendance={setAttendance} sort={sort} setSort={setSort} onUpdate={updateRow} onEdit={setEditing} onCsv={() => exportCsv(visibleRows)} />}
        {view === 'allergies' && <AllergyManager t={t.admin} language={language} rows={currentRows} total={visibleRows.length} page={page} onPage={setPage} allergyBreakdown={allergyBreakdown} onUpdate={updateRow} onCsv={() => exportCsv(visibleRows, true)} onExcel={() => exportExcel(visibleRows)} />}
        {view === 'qr' && <QrManager t={t.admin} />}
        {view === 'reports' && <Reports t={t.admin} rows={rows} onCsv={() => exportCsv(rows)} onExcel={() => exportExcel(rows)} onKitchen={() => exportCsv(rows.filter(hasAllergy), true)} />}
        {view === 'settings' && <SettingsPanel t={t.admin} />}
      </div>
    </section>
    {editing && <EditModal row={editing} language={language} t={t.admin} onChange={setEditing} onClose={() => setEditing(null)} onSave={saveEdit} />}
  </main>
}

function LanguageSwitch({ language, setLanguage }: { language: Language; setLanguage: (value: Language) => void }) {
  return <div className="language-switch"><button onClick={() => setLanguage('ja')} className={language === 'ja' ? 'selected' : ''}>日本語</button><button onClick={() => setLanguage('en')} className={language === 'en' ? 'selected' : ''}>EN</button></div>
}
function AdminLogin({ t, language, setLanguage, username, setUsername, password, setPassword, showPassword, setShowPassword, error, signingIn, onSubmit }: { t: AdminText; language: Language; setLanguage: (value: Language) => void; username: string; setUsername: (value: string) => void; password: string; setPassword: (value: string) => void; showPassword: boolean; setShowPassword: (value: boolean) => void; error: string; signingIn: boolean; onSubmit: (event: FormEvent) => void }) {
  return <main className="admin-login-page"><div className="admin-login-decoration" /><section className="admin-login-card"><a className="login-brand" href="/"><img src={import.meta.env.BASE_URL + 'assets/nkk-sakura-fuji-emblem.png'} alt="" /><span>NKK <small>WONDER HOTEL</small></span></a><div className="login-topline"><span><ShieldCheck /> {t.subtitle}</span><LanguageSwitch language={language} setLanguage={setLanguage} /></div><div className="login-heading"><span className="login-lock"><ShieldCheck /></span><h1>{t.signIn}</h1><p>{t.loginHelp}</p></div><form onSubmit={onSubmit}><label>{t.username}<input required autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} placeholder={t.usernameHint} /></label><label>{t.password}<span className="password-input"><input type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? t.hidePassword : t.showPassword}</button></span></label>{error && <p className="form-message error" role="alert">{error}</p>}<button className="primary-button login-submit" disabled={signingIn}>{signingIn ? t.signingIn : t.signIn}</button></form><a className="return-link" href="/">{t.returnToSite}</a></section></main>
}
function Overview({ t, counts, activeTabs, ratio, allergyBreakdown, latest, language, onSection }: { t: AdminText; counts: { total: number; attending: number; absent: number; allergies: number; comments: number; unread: number }; activeTabs: number | null; ratio: number; allergyBreakdown: [string, number][]; latest: Registration[]; language: Language; onSection: (view: View) => void }) {
  const metrics = [{ label: t.total, value: counts.total, icon: ClipboardList }, { label: t.attending, value: counts.attending, icon: Users }, { label: t.absent, value: counts.absent, icon: Users }, { label: t.allergies, value: counts.allergies, icon: AlertTriangle }, { label: t.commentsCount, value: counts.comments, icon: MessageSquareText }, { label: t.activeTabs, value: activeTabs ?? '—', icon: Users }]
  const max = Math.max(...allergyBreakdown.map(([, value]) => value), 1)
  return <><div className="dashboard-welcome"><div><span>{t.dashboard}</span><h2>{t.title}</h2><p>{t.subtitle}</p></div><button className="primary-button" onClick={() => onSection('registrations')}><ClipboardList />{t.registrations}</button></div><div className="admin-metrics">{metrics.map(item => { const Icon = item.icon; return <article key={item.label}><span><Icon /></span><b>{item.value}</b><small>{item.label}</small></article> })}</div><div className="dashboard-grid"><article className="dashboard-card attendance-chart"><header><div><span>{t.attending}</span><h3>{ratio}%</h3></div><div className="donut" style={{ background: 'conic-gradient(#34594A 0 ' + ratio + '%, #E5E2DC ' + ratio + '% 100%)' }}><span>{counts.total}</span></div></header><div className="chart-key"><span><i className="attending" />{t.attending}<b>{counts.attending}</b></span><span><i className="absent" />{t.absent}<b>{counts.absent}</b></span></div></article><article className="dashboard-card allergy-chart"><header><span>{t.allergyManagement}</span><button onClick={() => onSection('allergies')}>{t.view}</button></header>{allergyBreakdown.length ? <div className="allergy-bars">{allergyBreakdown.slice(0, 5).map(([label, value]) => <div key={label}><span>{label}</span><i><b style={{ width: Math.max(12, value / max * 100) + '%' }} /></i><strong>{value}</strong></div>)}</div> : <p className="admin-empty">{t.noRegistrations}</p>}</article><article className="dashboard-card activity-card"><header><span>{t.latest}</span><button onClick={() => onSection('registrations')}>{t.view}</button></header>{latest.length ? <div className="activity-list">{latest.map(row => <button key={row.id} onClick={() => onSection('registrations')}><b>{row.guest_name}</b><small>{formatDate(row.created_at, language)}</small><em className={row.attendance_status === 'attending' ? 'attending' : 'absent'}>{row.attendance_status === 'attending' ? t.attending : t.absent}</em></button>)}</div> : <p className="admin-empty">{t.noRegistrations}</p>}</article><article className="dashboard-card quick-card"><header><span>{t.quickActions}</span></header><button onClick={() => onSection('comments')}><MessageSquareText />{t.comments}<b>{counts.comments}</b></button><button onClick={() => onSection('allergies')}><Soup />{t.allergyManagement}<b>{counts.allergies}</b></button><p><Users />{activeTabs ?? '—'} {t.activeTabs}</p></article></div></>
}
function RegistrationManager({ t, language, loading, rows, total, page, onPage, query, setQuery, attendance, setAttendance, allergyOnly, setAllergyOnly, commentsOnly, setCommentsOnly, sort, setSort, onRefresh, onEdit, onDelete, onCsv, onExcel }: { t: AdminText; language: Language; loading: boolean; rows: Registration[]; total: number; page: number; onPage: (value: number) => void; query: string; setQuery: (value: string) => void; attendance: 'all' | Registration['attendance_status']; setAttendance: (value: 'all' | Registration['attendance_status']) => void; allergyOnly: boolean; setAllergyOnly: (value: boolean) => void; commentsOnly: boolean; setCommentsOnly: (value: boolean) => void; sort: 'created_at' | 'guest_name'; setSort: (value: 'created_at' | 'guest_name') => void; onRefresh: () => void; onEdit: (row: Registration) => void; onDelete: (id: string) => void; onCsv: () => void; onExcel: () => void }) {
  return <section><SectionHeading t={t} action={<button className="secondary-button" onClick={onRefresh}>{t.refresh}</button>} /><div className="admin-filters"><label className="search-field"><Search /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={translations[language].guest.search} /></label><select value={attendance} onChange={event => setAttendance(event.target.value as 'all' | Registration['attendance_status'])}><option value="all">{t.all}</option><option value="attending">{t.attending}</option><option value="not_attending">{t.absent}</option></select><label><input type="checkbox" checked={allergyOnly} onChange={event => setAllergyOnly(event.target.checked)} />{t.allergies}</label><label><input type="checkbox" checked={commentsOnly} onChange={event => setCommentsOnly(event.target.checked)} />{t.withComments}</label><select value={sort} onChange={event => setSort(event.target.value as 'created_at' | 'guest_name')}><option value="created_at">{t.sortNewest}</option><option value="guest_name">{t.sortName}</option></select><button onClick={onCsv}><Download />{t.exportCsv}</button><button onClick={onExcel}><FileSpreadsheet />{t.exportExcel}</button><button onClick={() => window.print()}><Printer />{t.print}</button></div>{loading ? <p>{t.loading}</p> : <><div className="registration-cards">{rows.length ? rows.map(row => <RegistrationCard key={row.id} row={row} language={language} t={t} onEdit={() => onEdit({ ...row })} onDelete={() => onDelete(row.id)} />) : <p className="admin-empty">{t.noResults}</p>}</div><Pagination page={page} total={total} t={t} onPage={onPage} /></>}</section>
}
function SectionHeading({ t, action }: { t: AdminText; action?: React.ReactNode }) { return <div className="admin-section-heading"><div><span>{t.registrations}</span><h2>{t.registrations}</h2></div>{action}</div> }
function RegistrationCard({ row, language, t, onEdit, onDelete }: { row: Registration; language: Language; t: AdminText; onEdit: () => void; onDelete: () => void }) {
  const guest = translations[language].guest
  return <article className="registration-card"><header><div><span>{guest.guestId} · {row.guest_code}</span><h3>{row.guest_name}</h3></div><em className={row.attendance_status === 'attending' ? 'attending' : 'absent'}>{row.attendance_status === 'attending' ? t.attending : t.absent}</em></header><dl><div><dt>{guest.guestId}</dt><dd className="guest-code-admin">{row.guest_code}</dd></div><div><dt>{t.allergies}</dt><dd>{row.food_allergies.length ? row.food_allergies.join(', ') : '—'}{row.other_allergies ? ' — ' + row.other_allergies : ''}</dd></div>{row.comments && <div><dt>{t.comments}</dt><dd>{row.comments}</dd></div>}<div><dt>{t.registeredAt}</dt><dd>{formatDate(row.created_at, language)}</dd></div></dl><footer><span className={'review-chip ' + row.review_status}>{statusText(row.review_status, t)}</span><div><button onClick={() => void copyGuestCode(row.guest_code)}><Copy />{guest.copyGuestId}</button><button onClick={onEdit}>{t.edit}</button><button className="danger" onClick={onDelete}><Trash2 />{t.delete}</button></div></footer></article>
}
function CommentsManager({ t, language, rows, total, page, onPage, query, setQuery, unreadOnly, setUnreadOnly, attendance, setAttendance, sort, setSort, onUpdate, onEdit, onCsv }: { t: AdminText; language: Language; rows: Registration[]; total: number; page: number; onPage: (value: number) => void; query: string; setQuery: (value: string) => void; unreadOnly: boolean; setUnreadOnly: (value: boolean) => void; attendance: 'all' | Registration['attendance_status']; setAttendance: (value: 'all' | Registration['attendance_status']) => void; sort: 'created_at' | 'guest_name'; setSort: (value: 'created_at' | 'guest_name') => void; onUpdate: (row: Registration, updates: Partial<Registration>) => void; onEdit: (row: Registration) => void; onCsv: () => void }) {
  return <section><div className="admin-section-heading"><div><span>{t.comments}</span><h2>{t.comments}</h2><p>{t.notesPrivate}</p></div><button className="secondary-button" onClick={onCsv}><Download />{t.exportCsv}</button></div><div className="admin-filters comments-filters"><label className="search-field"><Search /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t.search} /></label><label><input type="checkbox" checked={unreadOnly} onChange={event => setUnreadOnly(event.target.checked)} />{t.unreadComments}</label><select value={attendance} onChange={event => setAttendance(event.target.value as 'all' | Registration['attendance_status'])}><option value="all">{t.all}</option><option value="attending">{t.attending}</option><option value="not_attending">{t.absent}</option></select><select value={sort} onChange={event => setSort(event.target.value as 'created_at' | 'guest_name')}><option value="created_at">{t.sortNewest}</option><option value="guest_name">{t.sortName}</option></select></div><div className="comments-board">{rows.length ? rows.map(row => <article className={row.is_comment_read ? 'comment-admin-card' : 'comment-admin-card unread'} key={row.id}><header><div><span>{row.guest_name}</span><small>{formatDate(row.created_at, language)}</small></div><em className={row.attendance_status === 'attending' ? 'attending' : 'absent'}>{row.attendance_status === 'attending' ? t.attending : t.absent}</em></header><p>{row.comments}</p>{hasAllergy(row) && <small className="allergy-flag"><AlertTriangle />{row.food_allergies.filter(item => item !== 'none').join(', ')}</small>}<footer><div><button onClick={() => onUpdate(row, { is_comment_read: !row.is_comment_read })}>{row.is_comment_read ? t.markUnread : t.markRead}</button><button onClick={() => onEdit({ ...row })}>{t.edit}</button></div><select value={row.review_status} onChange={event => onUpdate(row, { review_status: event.target.value as ReviewStatus })}><option value="new">{t.new}</option><option value="under_review">{t.underReview}</option><option value="completed">{t.completed}</option></select></footer></article>) : <p className="admin-empty">{t.commentsEmpty}</p>}</div><Pagination page={page} total={total} t={t} onPage={onPage} /></section>
}
function AllergyManager({ t, language, rows, total, page, onPage, allergyBreakdown, onUpdate, onCsv, onExcel }: { t: AdminText; language: Language; rows: Registration[]; total: number; page: number; onPage: (value: number) => void; allergyBreakdown: [string, number][]; onUpdate: (row: Registration, updates: Partial<Registration>) => void; onCsv: () => void; onExcel: () => void }) {
  return <section><div className="admin-section-heading"><div><span>{t.allergyManagement}</span><h2>{t.allergyManagement}</h2><p>{t.kitchenNotice}</p></div><div className="inline-actions"><button className="secondary-button" onClick={onCsv}><Download />{t.exportCsv}</button><button className="secondary-button" onClick={onExcel}><FileSpreadsheet />{t.exportExcel}</button><button className="secondary-button" onClick={() => window.print()}><Printer />{t.print}</button></div></div><div className="allergy-summary">{allergyBreakdown.length ? allergyBreakdown.map(([name, total]) => <span key={name}>{name}<b>{total}</b></span>) : <p>{t.noRegistrations}</p>}</div><div className="kitchen-notice"><AlertTriangle /><p>{t.kitchenNotice}</p></div><div className="allergy-table">{rows.length ? rows.map(row => <article key={row.id}><header><div><h3>{row.guest_name}</h3><small>{formatDate(row.created_at, language)}</small></div><button className={row.allergy_reviewed_at ? 'reviewed' : ''} onClick={() => onUpdate(row, { allergy_reviewed_at: row.allergy_reviewed_at ? null : new Date().toISOString() })}><Check />{row.allergy_reviewed_at ? t.allergyReviewed : t.markAllergyReviewed}</button></header><p><b>{row.food_allergies.filter(item => item !== 'none').join(', ')}</b>{row.other_allergies ? ' — ' + row.other_allergies : ''}</p>{row.comments && <small>{t.comments}: {row.comments}</small>}</article>) : <p className="admin-empty">{t.noResults}</p>}</div><Pagination page={page} total={total} t={t} onPage={onPage} /></section>
}
function QrManager({ t }: { t: AdminText }) { return <section className="simple-admin-panel"><QrCode /><span>{t.qrManagement}</span><h2>NKK Wonder Hotel</h2><p>Guest invitation QR codes are managed from the public guest site. The fixed production address remains <b>https://nkk-wonder.pages.dev</b>.</p><a className="primary-button" href="/#qr">{t.qrManagement}</a></section> }
function Reports({ t, rows, onCsv, onExcel, onKitchen }: { t: AdminText; rows: Registration[]; onCsv: () => void; onExcel: () => void; onKitchen: () => void }) { return <section><div className="admin-section-heading"><div><span>{t.reports}</span><h2>{t.reports}</h2><p>{rows.length} {t.total}</p></div></div><div className="report-cards"><article><Download /><h3>{t.exportCsv}</h3><p>{t.registrations}</p><button className="primary-button" onClick={onCsv}>{t.exportCsv}</button></article><article><FileSpreadsheet /><h3>{t.exportExcel}</h3><p>{t.registrations}</p><button className="primary-button" onClick={onExcel}>{t.exportExcel}</button></article><article><Soup /><h3>{t.exportKitchen}</h3><p>{t.kitchenNotice}</p><button className="primary-button" onClick={onKitchen}>{t.exportKitchen}</button></article></div></section> }
function SettingsPanel({ t }: { t: AdminText }) { return <section className="simple-admin-panel"><ShieldCheck /><span>{t.settings}</span><h2>{t.title}</h2><p>Administrator access is enforced by Supabase Auth, the event_admins allow-list, and Row Level Security. This dashboard never stores administrator credentials in the browser.</p><p>{t.notesPrivate}</p></section> }
function Pagination({ page, total, t, onPage }: { page: number; total: number; t: AdminText; onPage: (value: number) => void }) { const pages = Math.max(1, Math.ceil(total / pageSize)); return <nav className="admin-pagination"><button disabled={page === 0} onClick={() => onPage(Math.max(0, page - 1))}><ChevronLeft />{t.previous}</button><span>{page + 1} / {pages} · {total} {t.of}</span><button disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>{t.next}<ChevronRight /></button></nav> }
function EditModal({ row, language, t, onChange, onClose, onSave }: { row: Registration; language: Language; t: AdminText; onChange: (row: Registration) => void; onClose: () => void; onSave: () => void }) { const guest = translations[language].guest; return <div className="edit-modal" role="dialog" aria-modal="true"><form onSubmit={event => { event.preventDefault(); void onSave() }}><header><div><span>{guest.guestId}: {row.guest_code}</span><h2>{t.edit}</h2></div><button type="button" aria-label={t.close} onClick={onClose}><X /></button></header><div className="guest-code-detail"><b>{guest.guestId}</b><span>{row.guest_code}</span><button type="button" onClick={() => void copyGuestCode(row.guest_code)}><Copy />{guest.copyGuestId}</button></div><label>{t.registeredAt}<input value={row.guest_name} maxLength={100} onChange={event => onChange({ ...row, guest_name: event.target.value })} /></label><label>{t.status}<select value={row.attendance_status} onChange={event => onChange({ ...row, attendance_status: event.target.value as Registration['attendance_status'] })}><option value="attending">{t.attending}</option><option value="not_attending">{t.absent}</option></select></label><label>{t.allergies}<input value={row.food_allergies.join(', ')} onChange={event => onChange({ ...row, food_allergies: event.target.value.split(',').map(item => item.trim()).filter(Boolean) })} /></label><label>{t.comments}<textarea value={row.comments ?? ''} maxLength={500} onChange={event => onChange({ ...row, comments: event.target.value })} /></label><label>{t.reviewStatus}<select value={row.review_status} onChange={event => onChange({ ...row, review_status: event.target.value as ReviewStatus })}><option value="new">{t.new}</option><option value="under_review">{t.underReview}</option><option value="completed">{t.completed}</option></select></label><label>{t.internalNotes}<textarea value={row.internal_notes ?? ''} maxLength={2000} placeholder={t.internalNotesPlaceholder} onChange={event => onChange({ ...row, internal_notes: event.target.value })} /></label><p className="private-note"><ShieldCheck />{t.notesPrivate}</p><p className="edit-date">{formatDate(row.created_at, language)}</p><footer><button className="primary-button">{t.save}</button><button className="secondary-button" type="button" onClick={onClose}>{t.cancel}</button></footer></form></div> }
