import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Download, FileSpreadsheet, LogOut, Printer, Search, ShieldAlert, Trash2 } from 'lucide-react'
import { supabase, supabaseConfigured } from './lib/supabase'
import { translations, type Language, type Translation } from './i18n'

type Registration = { id: string; guest_name: string; attendance_status: 'attending' | 'not_attending'; food_allergies: string[]; other_allergies: string | null; comments: string | null; language: Language; created_at: string; updated_at: string }
type Props = { language: Language; setLanguage: (language: Language) => void }

const csvSafe = (value: unknown) => {
  const text = String(value ?? '').replace(/\r?\n/g, ' ')
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}
const download = (body: string, filename: string, type = 'text/csv;charset=utf-8') => { const url = URL.createObjectURL(new Blob([body], { type })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url) }
const formatDate = (value: string, language: Language) => new Intl.DateTimeFormat(language === 'ja' ? 'ja-JP' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tokyo' }).format(new Date(value))
const xmlEscape = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export default function AdminDashboard({ language, setLanguage }: Props) {
  const t = translations[language]
  const [sessionReady, setSessionReady] = useState(false)
  const [authorised, setAuthorised] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [attemptedSignIn, setAttemptedSignIn] = useState(false)
  const [rows, setRows] = useState<Registration[]>([])
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [attendance, setAttendance] = useState<'all' | Registration['attendance_status']>('all')
  const [allergyOnly, setAllergyOnly] = useState(false)
  const [sort, setSort] = useState<'created_at' | 'guest_name'>('created_at')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<Registration | null>(null)
  const pageSize = 12

  const checkAuthorisation = async () => {
    if (!supabase) { setSessionReady(true); return }
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSessionReady(true); return }
    const { data, error } = await supabase.rpc('is_event_admin')
    setAuthorised(!error && data === true); setSessionReady(true)
  }
  const loadRows = async () => {
    if (!supabase || !authorised) return
    setLoading(true)
    const { data, error } = await supabase.from('guest_registrations').select('id, guest_name, attendance_status, food_allergies, other_allergies, comments, language, created_at, updated_at').order('created_at', { ascending: false })
    if (!error) setRows((data ?? []) as Registration[])
    setLoading(false)
  }
  useEffect(() => { void checkAuthorisation() }, [])
  useEffect(() => { void loadRows() }, [authorised])

  const signIn = async (event: FormEvent) => { event.preventDefault(); if (!supabase) return; setAttemptedSignIn(true); setAuthError(''); const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) { setAuthError(error.message); return } await checkAuthorisation() }
  const signOut = async () => { await supabase?.auth.signOut(); setAuthorised(false); setRows([]); setSessionReady(true) }
  const filtered = useMemo(() => rows.filter(row => (!query || row.guest_name.toLocaleLowerCase().includes(query.toLocaleLowerCase())) && (attendance === 'all' || row.attendance_status === attendance) && (!allergyOnly || (row.food_allergies ?? []).some(item => item !== 'none'))).sort((a, b) => sort === 'guest_name' ? a.guest_name.localeCompare(b.guest_name, 'ja') : b.created_at.localeCompare(a.created_at)), [rows, query, attendance, allergyOnly, sort])
  const currentRows = filtered.slice(page * pageSize, page * pageSize + pageSize)
  const counts = { total: rows.length, attending: rows.filter(row => row.attendance_status === 'attending').length, absent: rows.filter(row => row.attendance_status === 'not_attending').length, allergies: rows.filter(row => row.food_allergies.some(item => item !== 'none')).length }
  useEffect(() => setPage(0), [query, attendance, allergyOnly, sort])
  const saveEdit = async () => { if (!editing || !supabase) return; const { error } = await supabase.from('guest_registrations').update({ guest_name: editing.guest_name.trim(), attendance_status: editing.attendance_status, food_allergies: editing.attendance_status === 'attending' ? editing.food_allergies : [], other_allergies: editing.attendance_status === 'attending' ? editing.other_allergies : null, comments: editing.comments?.trim() || null }).eq('id', editing.id); if (!error) { setEditing(null); await loadRows() } }
  const remove = async (id: string) => { if (!supabase || !window.confirm(language === 'ja' ? 'この登録を削除しますか？' : 'Delete this registration?')) return; const { error } = await supabase.from('guest_registrations').delete().eq('id', id); if (!error) await loadRows() }
  const exportCsv = (kitchen = false) => { const source = kitchen ? rows.filter(row => row.attendance_status === 'attending' && row.food_allergies.some(item => item !== 'none')) : filtered; const headers = kitchen ? ['Guest name', 'Allergies', 'Other allergies'] : ['Guest name', 'Attendance', 'Food allergies', 'Other allergies', 'Comments', 'Language', 'Registered at']; const body = [headers, ...source.map(row => kitchen ? [row.guest_name, row.food_allergies.join(', '), row.other_allergies] : [row.guest_name, row.attendance_status, row.food_allergies.join(', '), row.other_allergies, row.comments, row.language, formatDate(row.created_at, language)])].map(line => line.map(csvSafe).join(',')).join('\r\n'); download(`\ufeff${body}`, kitchen ? 'nkk-kitchen-allergies.csv' : 'nkk-registrations.csv') }
  const exportExcel = () => { const cells = [['Guest name', 'Attendance', 'Food allergies', 'Comments', 'Registered at'], ...filtered.map(row => [row.guest_name, row.attendance_status, row.food_allergies.join(', '), row.comments ?? '', formatDate(row.created_at, language)])]; const rowsXml = cells.map(line => `<Row>${line.map(value => `<Cell><Data ss:Type="String">${xmlEscape(/^[=+\-@]/.test(String(value)) ? `'${value}` : value)}</Data></Cell>`).join('')}</Row>`).join(''); const workbook = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Registrations"><Table>${rowsXml}</Table></Worksheet></Workbook>`; download(workbook, 'nkk-registrations.xls', 'application/vnd.ms-excel') }

  if (!supabaseConfigured) return <main className="admin-shell"><p className="form-message error">Supabase must be configured before administrator access is available.</p></main>
  if (!sessionReady) return <main className="admin-shell"><p>{t.admin.loading}</p></main>
  if (!authorised) return <main className="admin-shell"><div className="admin-login"><a href="/">← NKK Wonder Hotel</a><div className="language-switch" aria-label="Language"><button onClick={() => setLanguage('ja')} className={language === 'ja' ? 'selected' : ''}>日本語</button><button onClick={() => setLanguage('en')} className={language === 'en' ? 'selected' : ''}>English</button></div><h1>{t.admin.signIn}</h1><form onSubmit={signIn}><label>{t.admin.email}<input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label><label>{t.admin.password}<input type="password" required autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /></label>{authError && <p className="form-message error" role="alert">{authError}</p>}<button className="primary-button">{t.admin.signIn}</button></form>{attemptedSignIn && !authError && <p className="admin-note"><ShieldAlert aria-hidden="true" />{t.admin.unauthorised}</p>}</div></main>
  return <main className="admin-shell"><header className="admin-header"><a href="/">NKK WONDER HOTEL</a><h1>{t.admin.title}</h1><button className="secondary-button" onClick={() => void signOut()}><LogOut aria-hidden="true" />{t.admin.logout}</button></header><div className="admin-content"><div className="metrics"><article><b>{counts.total}</b><span>{t.admin.total}</span></article><article><b>{counts.attending}</b><span>{t.admin.attending}</span></article><article><b>{counts.absent}</b><span>{t.admin.absent}</span></article><article><b>{counts.allergies}</b><span>{t.admin.allergies}</span></article></div><div className="admin-toolbar"><label><Search aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t.admin.search} /></label><select value={attendance} onChange={event => setAttendance(event.target.value as typeof attendance)}><option value="all">{t.admin.all}</option><option value="attending">{t.admin.attending}</option><option value="not_attending">{t.admin.absent}</option></select><label className="compact-check"><input type="checkbox" checked={allergyOnly} onChange={event => setAllergyOnly(event.target.checked)} />{t.admin.allergies}</label><select value={sort} onChange={event => setSort(event.target.value as typeof sort)}><option value="created_at">Date</option><option value="guest_name">Name</option></select><button className="secondary-button" onClick={() => exportCsv()}><Download />{t.admin.exportCsv}</button><button className="secondary-button" onClick={() => exportExcel()}><FileSpreadsheet />Excel</button><button className="secondary-button" onClick={() => exportCsv(true)}>{t.admin.exportKitchen}</button><button className="secondary-button" onClick={() => window.print()}><Printer />Print</button></div>{loading ? <p>{t.admin.loading}</p> : <div className="admin-table-wrap"><table><thead><tr><th>{t.rsvp.name}</th><th>{t.rsvp.attend}</th><th>{t.admin.allergies}</th><th>{t.rsvp.comments}</th><th>Date</th><th>Actions</th></tr></thead><tbody>{currentRows.length ? currentRows.map(row => <tr key={row.id}><td>{row.guest_name}</td><td>{row.attendance_status === 'attending' ? t.admin.attending : t.admin.absent}</td><td>{row.food_allergies.join(', ')}{row.other_allergies && ` — ${row.other_allergies}`}</td><td>{row.comments || '—'}</td><td>{formatDate(row.created_at, language)}</td><td><button className="text-action" onClick={() => setEditing({ ...row })}>Edit</button><button className="text-action danger" onClick={() => void remove(row.id)}><Trash2 aria-hidden="true" />{t.admin.delete}</button></td></tr>) : <tr><td colSpan={6}>{t.admin.noResults}</td></tr>}</tbody></table></div>}<div className="pagination"><button disabled={page === 0} onClick={() => setPage(Math.max(0, page - 1))}>←</button><span>{page + 1} / {Math.max(1, Math.ceil(filtered.length / pageSize))}</span><button disabled={(page + 1) * pageSize >= filtered.length} onClick={() => setPage(page + 1)}>→</button></div></div>{editing && <div className="edit-modal" role="dialog" aria-modal="true" aria-label="Edit registration"><form onSubmit={event => { event.preventDefault(); void saveEdit() }}><h2>Edit registration</h2><label>{t.rsvp.name}<input value={editing.guest_name} maxLength={100} onChange={event => setEditing({ ...editing, guest_name: event.target.value })} /></label><label>{t.rsvp.attend}<select value={editing.attendance_status} onChange={event => setEditing({ ...editing, attendance_status: event.target.value as Registration['attendance_status'] })}><option value="attending">{t.admin.attending}</option><option value="not_attending">{t.admin.absent}</option></select></label><label>Allergies (comma separated)<input value={editing.food_allergies.join(', ')} onChange={event => setEditing({ ...editing, food_allergies: event.target.value.split(',').map(item => item.trim()).filter(Boolean) })} /></label><label>{t.rsvp.comments}<textarea value={editing.comments ?? ''} maxLength={500} onChange={event => setEditing({ ...editing, comments: event.target.value })} /></label><div className="button-row"><button className="primary-button">{t.admin.save}</button><button className="secondary-button" type="button" onClick={() => setEditing(null)}>{t.admin.cancel}</button></div></form></div>}</main>
}
