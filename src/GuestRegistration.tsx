import { FormEvent, useEffect, useState } from 'react'
import { CheckCircle2, LoaderCircle, ShieldCheck } from 'lucide-react'
import { supabase, supabaseConfigured } from './lib/supabase'
import { allergyKeys, normaliseForSubmission, toggleAllergy, validateRegistration, type AllergyKey, type AttendanceStatus } from './lib/registration'
import type { Language, Translation } from './i18n'

type Props = { language: Language; t: Translation; onNavigate: (id: string) => void }
type FormState = { guestName: string; attendanceStatus: AttendanceStatus | ''; foodAllergies: AllergyKey[]; otherAllergies: string; comments: string; submissionToken: string }
const freshState = (): FormState => ({ guestName: '', attendanceStatus: '', foodAllergies: [], otherAllergies: '', comments: '', submissionToken: crypto.randomUUID() })

export default function GuestRegistration({ language, t, onNavigate }: Props) {
  const [form, setForm] = useState<FormState>(freshState)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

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
    const { error: submitError } = await supabase.functions.invoke('submit-registration', { body: normaliseForSubmission(input) })
    setSubmitting(false)
    if (submitError) { setError(t.rsvp.genericError); return }
    setSuccess(true)
  }

  if (success) return <section className="rsvp-section" id="rsvp"><div className="content-width"><div className="registration-success" role="status"><CheckCircle2 /><h2>{t.rsvp.successTitle}</h2><p>{t.rsvp.successBody}</p><div className="button-row"><button className="primary-button" onClick={() => onNavigate('event')}>{t.rsvp.viewEvent}</button><button className="secondary-button" onClick={() => onNavigate('location')}>{t.hero.directions}</button><button className="secondary-button" onClick={() => onNavigate('rooms')}>{t.hero.rooms}</button><button className="secondary-button" onClick={() => onNavigate('home')}>{t.nav.home}</button></div></div></div></section>

  return <section className="rsvp-section" id="rsvp" aria-labelledby="rsvp-title"><div className="content-width narrow-content"><div className="section-heading"><span className="eyebrow">{t.rsvp.label}</span><h2 id="rsvp-title">{t.rsvp.title}</h2><p>{t.rsvp.intro}</p></div>{!supabaseConfigured && <p className="form-message error" role="alert">{t.rsvp.unavailable}</p>}
    <form className="registration-form" onSubmit={submit} noValidate>
      <label htmlFor="registration-name">{t.rsvp.name}<input id="registration-name" required maxLength={100} autoComplete="name" value={form.guestName} onChange={event => setForm({ ...form, guestName: event.target.value })} placeholder={t.rsvp.namePlaceholder} disabled={submitting} /></label>
      <div className="field-counter"><span>{form.guestName.length}/100</span></div>
      <fieldset><legend>{t.rsvp.attend}</legend><div className="attendance-options"><label className={form.attendanceStatus === 'attending' ? 'choice selected' : 'choice'}><input type="radio" name="attendance" value="attending" checked={form.attendanceStatus === 'attending'} onChange={() => setForm({ ...form, attendanceStatus: 'attending' })} />{t.rsvp.attending}</label><label className={form.attendanceStatus === 'not_attending' ? 'choice selected' : 'choice'}><input type="radio" name="attendance" value="not_attending" checked={form.attendanceStatus === 'not_attending'} onChange={() => setForm({ ...form, attendanceStatus: 'not_attending' })} />{t.rsvp.notAttending}</label></div></fieldset>
      {form.attendanceStatus === 'attending' && <fieldset className="allergy-fieldset"><legend>{t.rsvp.allergyTitle}</legend><p className="field-help">{t.rsvp.allergyRequired}</p><div className="allergy-grid">{allergyKeys.map(key => <label key={key} className={form.foodAllergies.includes(key) ? 'allergy-choice selected' : 'allergy-choice'}><input type="checkbox" checked={form.foodAllergies.includes(key)} onChange={() => { const next = toggleAllergy(form.foodAllergies, key); setForm({ ...form, foodAllergies: next, otherAllergies: next.includes('other') ? form.otherAllergies : '' }) }} />{t.allergies[key]}</label>)}</div>{form.foodAllergies.includes('other') && <label htmlFor="other-allergies">{t.rsvp.otherAllergies}<textarea id="other-allergies" maxLength={500} value={form.otherAllergies} onChange={event => setForm({ ...form, otherAllergies: event.target.value })} placeholder={t.rsvp.otherPlaceholder} /></label>}</fieldset>}
      <label htmlFor="comments">{t.rsvp.comments}<textarea id="comments" maxLength={500} value={form.comments} onChange={event => setForm({ ...form, comments: event.target.value })} placeholder={t.rsvp.commentsPlaceholder} /></label><div className="field-counter"><span>{form.comments.length}/500</span></div>
      <p className="privacy-notice"><ShieldCheck aria-hidden="true" />{t.rsvp.privacy}</p>
      {error && <p className="form-message error" role="alert">{error}</p>}
      <button className="primary-button submit-button" disabled={submitting || !supabaseConfigured}>{submitting && <LoaderCircle className="is-spinning" aria-hidden="true" />}{submitting ? t.rsvp.submitting : t.rsvp.submit}</button>
    </form>
  </div></section>
}
