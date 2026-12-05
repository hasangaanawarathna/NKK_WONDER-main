import { FormEvent, useEffect, useState } from 'react'
import { CheckCircle2, Copy, Download, Home, LoaderCircle, MapPin, Navigation, Printer, ShieldCheck } from 'lucide-react'
import { supabase, supabaseConfigured } from './lib/supabase'
import { allergyKeys, isGuestCode, normaliseForSubmission, toggleAllergy, validateRegistration, type AllergyKey, type AttendanceStatus } from './lib/registration'
import { hotelConfig } from './config'
import type { Language, Translation } from './i18n'

type Props = { language: Language; t: Translation; onNavigate: (id: string) => void }
type FormState = { guestName: string; attendanceStatus: AttendanceStatus | ''; foodAllergies: AllergyKey[]; otherAllergies: string; comments: string; submissionToken: string }
type Confirmation = { guestName: string; attendanceStatus: AttendanceStatus; guestCode: string }
const freshState = (): FormState => ({ guestName: '', attendanceStatus: '', foodAllergies: [], otherAllergies: '', comments: '', submissionToken: crypto.randomUUID() })

const copyText = async (value: string) => {
  try { await navigator.clipboard.writeText(value) } catch { window.prompt('Copy Guest ID', value) }
}

const loadImage = (source: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = reject
  image.src = source
})

async function downloadConfirmationCard(confirmation: Confirmation, t: Translation['confirmation']) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600; canvas.height = 1000
  const context = canvas.getContext('2d')
  if (!context) return
  await document.fonts?.ready
  context.fillStyle = '#f8f4eb'; context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = '#0e2032'; context.fillRect(0, 0, canvas.width, 230)
  context.strokeStyle = '#e4c28a'; context.lineWidth = 4; context.strokeRect(34, 34, canvas.width - 68, canvas.height - 68)
  try {
    const logo = await loadImage(import.meta.env.BASE_URL + 'assets/nkk-sakura-fuji-emblem.png')
    context.drawImage(logo, 90, 54, 128, 128)
  } catch { /* The card remains usable if the decorative logo cannot load. */ }
  context.fillStyle = '#e4c28a'; context.font = '700 29px sans-serif'; context.fillText('NKK WONDER HOTEL', 250, 105)
  context.fillStyle = '#ffffff'; context.font = '600 46px serif'; context.fillText(t.success, 250, 165)
  const attending = confirmation.attendanceStatus === 'attending'
  const status = attending ? t.attending : t.notAttending
  const message = attending ? t.attendingMessage : t.absentMessage
  context.fillStyle = '#34594a'; context.fillRect(112, 290, 1376, 90)
  context.fillStyle = '#ffffff'; context.font = '700 31px sans-serif'; context.fillText(status, 155, 348)
  context.fillStyle = '#263946'; context.font = '700 30px sans-serif'; context.fillText(t.guestId.toUpperCase(), 130, 475)
  context.fillStyle = '#b07b35'; context.font = '700 60px monospace'; context.fillText(confirmation.guestCode, 130, 550)
  context.fillStyle = '#263946'; context.font = '600 35px sans-serif'; context.fillText(confirmation.guestName, 130, 650)
  context.fillStyle = '#55656a'; context.font = '400 26px sans-serif'; context.fillText(t.eventDate, 130, 730)
  context.fillText(t.eventTime, 130, 780)
  context.fillText(t.venue, 130, 830)
  context.fillStyle = '#34594a'; context.font = '500 25px sans-serif'; context.fillText(message, 130, 910)
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = `nkk-confirmation-${confirmation.guestCode}.png`
  link.click()
}

export default function GuestRegistration({ language, t, onNavigate }: Props) {
  const [form, setForm] = useState<FormState>(freshState)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (form.attendanceStatus === 'not_attending') setForm(current => ({ ...current, foodAllergies: [], otherAllergies: '' }))
  }, [form.attendanceStatus])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const input = { ...form, language }
    const problem = validateRegistration(input)
    if (problem) {
      setError(problem === 'name' ? t.rsvp.requiredName : problem === 'attendance' ? t.rsvp.selectStatus : problem === 'allergies' ? t.rsvp.allergyRequiredError : problem === 'otherAllergies' ? t.rsvp.otherAllergyRequired : t.rsvp.genericError)
      return
    }
    if (!supabase) { setError(t.rsvp.unavailable); return }
    setSubmitting(true); setError('')
    const { data, error: submitError } = await supabase.functions.invoke('submit-registration', { body: normaliseForSubmission(input) })
    setSubmitting(false)
    if (submitError || !isGuestCode(data?.guest_code)) { setError(t.rsvp.genericError); return }
    setConfirmation({ guestName: form.guestName.trim(), attendanceStatus: form.attendanceStatus as AttendanceStatus, guestCode: data.guest_code })
    window.dispatchEvent(new Event('nkk-registration-created'))
  }

  if (confirmation) {
    const attending = confirmation.attendanceStatus === 'attending'
    const confirm = t.confirmation
    const copyGuestId = async () => { await copyText(confirmation.guestCode); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
    const printCard = () => {
      document.body.classList.add('printing-confirmation')
      window.addEventListener('afterprint', () => document.body.classList.remove('printing-confirmation'), { once: true })
      window.print()
    }
    const locationUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(hotelConfig.venue.verifiedAddress || hotelConfig.venue.mapQuery)
    return <section className="rsvp-section" id="rsvp"><div className="content-width"><article className={'confirmation-card ' + (attending ? 'is-attending' : 'is-not-attending')} role="status"><header><img src={import.meta.env.BASE_URL + 'assets/nkk-sakura-fuji-emblem.png'} alt="NKK Wonder Hotel" /><div><span>NKK WONDER HOTEL</span><h2>{confirm.success}</h2></div><CheckCircle2 aria-hidden="true" /></header><p className="confirmation-thanks">{confirm.thanks}</p><p className="confirmation-status">{attending ? confirm.attending : confirm.notAttending}</p><dl><div><dt>{confirm.guestId}</dt><dd className="guest-code">{confirmation.guestCode}</dd></div><div><dt>{t.rsvp.name}</dt><dd>{confirmation.guestName}</dd></div><div><dt>{t.event.date}</dt><dd>{confirm.eventDate}</dd></div><div><dt>{t.event.time}</dt><dd>{confirm.eventTime}</dd></div><div><dt>{t.event.venue}</dt><dd>{confirm.venue}</dd></div></dl><p className="confirmation-message">{attending ? confirm.attendingMessage : confirm.absentMessage}</p><div className="confirmation-actions"><button className="primary-button" onClick={() => void copyGuestId()}><Copy />{copied ? confirm.copiedGuestId : confirm.copyGuestId}</button><button className="secondary-button" onClick={() => void downloadConfirmationCard(confirmation, confirm)}><Download />{confirm.download}</button><button className="secondary-button" onClick={printCard}><Printer />{confirm.print}</button><a className="secondary-button" href={locationUrl} target="_blank" rel="noreferrer"><MapPin />{confirm.openLocation}</a><button className="secondary-button" onClick={() => onNavigate('rooms')}><Navigation />{confirm.findRoom}</button><button className="secondary-button" onClick={() => onNavigate('home')}><Home />{confirm.returnHome}</button></div></article></div></section>
  }

  return <section className="rsvp-section" id="rsvp" aria-labelledby="rsvp-title"><div className="content-width narrow-content"><div className="section-heading"><span className="eyebrow">{t.rsvp.label}</span><h2 id="rsvp-title">{t.rsvp.title}</h2><p>{t.rsvp.intro}</p></div>{!supabaseConfigured && <p className="form-message error" role="alert">{t.rsvp.unavailable}</p>}
    <form className="registration-form" onSubmit={submit} noValidate>
      <label htmlFor="registration-name">{t.rsvp.name}<input id="registration-name" required maxLength={100} autoComplete="name" value={form.guestName} onChange={event => setForm({ ...form, guestName: event.target.value })} placeholder={t.rsvp.namePlaceholder} disabled={submitting} /></label>
      <div className="field-counter"><span>{form.guestName.length}/100</span></div>
      <fieldset><legend>{t.rsvp.attend}</legend><div className="attendance-options"><label className={form.attendanceStatus === 'attending' ? 'choice selected' : 'choice'}><input type="radio" name="attendance" value="attending" checked={form.attendanceStatus === 'attending'} onChange={() => setForm({ ...form, attendanceStatus: 'attending' })} />{t.rsvp.attending}</label><label className={form.attendanceStatus === 'not_attending' ? 'choice selected' : 'choice'}><input type="radio" name="attendance" value="not_attending" checked={form.attendanceStatus === 'not_attending'} onChange={() => setForm({ ...form, attendanceStatus: 'not_attending' })} />{t.rsvp.notAttending}</label></div></fieldset>
      {form.attendanceStatus === 'attending' && <fieldset className="allergy-fieldset"><legend>{t.rsvp.allergyTitle}</legend><p className="field-help">{t.rsvp.allergyRequired}</p><div className="allergy-grid">{allergyKeys.map(key => <label key={key} className={form.foodAllergies.includes(key) ? 'allergy-choice selected' : 'allergy-choice'}><input type="checkbox" checked={form.foodAllergies.includes(key)} onChange={() => { const next = toggleAllergy(form.foodAllergies, key); setForm({ ...form, foodAllergies: next, otherAllergies: next.includes('none') ? '' : form.otherAllergies }) }} />{t.allergies[key]}</label>)}</div><label htmlFor="other-allergies">{t.rsvp.otherAllergies}<textarea className="compact-textarea" id="other-allergies" rows={2} maxLength={500} value={form.otherAllergies} onChange={event => { const otherAllergies = event.target.value; setForm({ ...form, otherAllergies, foodAllergies: otherAllergies.trim() ? form.foodAllergies.filter(key => key !== 'none') : form.foodAllergies }) }} placeholder={t.rsvp.otherPlaceholder} /></label></fieldset>}
      <label htmlFor="comments">{t.rsvp.comments}<textarea id="comments" maxLength={500} value={form.comments} onChange={event => setForm({ ...form, comments: event.target.value })} placeholder={t.rsvp.commentsPlaceholder} /></label><div className="field-counter"><span>{form.comments.length}/500</span></div>
      <p className="privacy-notice"><ShieldCheck aria-hidden="true" />{t.rsvp.privacy}</p>
      {error && <p className="form-message error" role="alert">{error}</p>}
      <button className="primary-button submit-button" disabled={submitting || !supabaseConfigured}>{submitting && <LoaderCircle className="is-spinning" aria-hidden="true" />}{submitting ? t.rsvp.submitting : t.rsvp.submit}</button>
    </form>
  </div></section>
}
