import { hotelConfig } from '../config'
import type { Language } from '../i18n'

export const allergyKeys = ['none', 'peanuts', 'treeNuts', 'milk', 'eggs', 'wheat', 'shrimp', 'crab', 'buckwheat', 'soybeans', 'fish', 'other'] as const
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
  if (input.attendanceStatus === 'attending' && input.foodAllergies.length === 0) return 'allergies'
  if (input.attendanceStatus === 'attending' && input.foodAllergies.includes('other') && (!cleanText(input.otherAllergies ?? '') || cleanText(input.otherAllergies ?? '').length > 500)) return 'otherAllergies'
  if (cleanText(input.comments).length > hotelConfig.registration.maxCommentLength) return 'comments'
  return null
}

export function normaliseForSubmission(input: RegistrationInput) {
  const attending = input.attendanceStatus === 'attending'
  return { guest_name: cleanText(input.guestName), attendance_status: input.attendanceStatus, food_allergies: attending ? input.foodAllergies : [], other_allergies: attending && input.foodAllergies.includes('other') ? cleanText(input.otherAllergies ?? '') : null, comments: cleanText(input.comments) || null, language: input.language, submission_token: input.submissionToken }
}
