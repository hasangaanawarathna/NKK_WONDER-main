import { hotelConfig } from '../config'
import type { Language } from '../i18n'

// The public RSVP keeps the quick choices deliberately small. Historical records
// can still contain the broader legacy set stored in Supabase.
export const allergyKeys = ['none', 'peanuts', 'other'] as const
export type AllergyKey = (typeof allergyKeys)[number]
export type AttendanceStatus = 'attending' | 'not_attending'

export type RegistrationInput = { guestName: string; attendanceStatus: AttendanceStatus | ''; foodAllergies: AllergyKey[]; otherAllergies?: string; comments: string; language: Language; submissionToken: string }
export const isGuestCode = (value: unknown): value is string => typeof value === 'string' && /^NKK-2027-\d{4,}$/.test(value)

export function cleanText(value: string) { return value.trim().replace(/\s{2,}/g, ' ') }

export function toggleAllergy(current: AllergyKey[], selected: AllergyKey): AllergyKey[] {
  if (selected === 'none') return current.includes('none') ? [] : ['none']
  const withoutNone = current.filter(item => item !== 'none')
  return withoutNone.includes(selected) ? withoutNone.filter(item => item !== selected) : [...withoutNone, selected]
}

export function validateRegistration(input: RegistrationInput): 'name' | 'attendance' | 'allergies' | 'otherAllergies' | 'comments' | null {
  if (!cleanText(input.guestName) || cleanText(input.guestName).length > hotelConfig.registration.maxNameLength) return 'name'
  if (!input.attendanceStatus) return 'attendance'
  const otherAllergies = cleanText(input.otherAllergies ?? '')
  if (input.attendanceStatus === 'attending' && !input.foodAllergies.length) return 'allergies'
  if (input.attendanceStatus === 'attending' && (input.foodAllergies.includes('none') && (input.foodAllergies.length > 1 || otherAllergies))) return 'allergies'
  if (input.attendanceStatus === 'attending' && input.foodAllergies.includes('other') && (!otherAllergies || otherAllergies.length > 500)) return 'otherAllergies'
  if (input.attendanceStatus === 'attending' && !input.foodAllergies.includes('other') && otherAllergies) return 'otherAllergies'
  if (cleanText(input.comments).length > hotelConfig.registration.maxCommentLength) return 'comments'
  return null
}

export function normaliseForSubmission(input: RegistrationInput) {
  const attending = input.attendanceStatus === 'attending'
  return { guest_name: cleanText(input.guestName), attendance_status: input.attendanceStatus, food_allergies: attending ? input.foodAllergies : [], other_allergies: attending && input.foodAllergies.includes('other') ? cleanText(input.otherAllergies ?? '') || null : null, comments: cleanText(input.comments) || null, language: input.language, submission_token: input.submissionToken }
}
