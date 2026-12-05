import { describe, expect, it } from 'vitest'
import { isGuestCode, normaliseForSubmission, toggleAllergy, validateRegistration, type RegistrationInput } from './registration'

const input = (overrides: Partial<RegistrationInput> = {}): RegistrationInput => ({
  guestName: 'Hana Yamada',
  attendanceStatus: 'attending',
  foodAllergies: ['none'],
  otherAllergies: '',
  comments: '',
  language: 'ja',
  submissionToken: '16d26013-9a34-4fed-b965-c4e5414fb623',
  ...overrides,
})

describe('allergy selection', () => {
  it('keeps no-known-allergies mutually exclusive', () => {
    expect(toggleAllergy(['peanuts'], 'none')).toEqual(['none'])
    expect(toggleAllergy(['none'], 'peanuts')).toEqual(['peanuts'])
  })
})

describe('RSVP validation and normalization', () => {
  it('accepts only server-format Guest IDs for a confirmation card', () => {
    expect(isGuestCode('NKK-2027-0001')).toBe(true)
    expect(isGuestCode('NKK-2027-12')).toBe(false)
    expect(isGuestCode('NKK-2026-0001')).toBe(false)
  })

  it('requires an explicit attendance choice and allergy response when attending', () => {
    expect(validateRegistration(input({ attendanceStatus: '' }))).toBe('attendance')
    expect(validateRegistration(input({ foodAllergies: [] }))).toBe('allergies')
  })

  it('allows peanuts and other food allergies to be selected together', () => {
    expect(toggleAllergy(['peanuts'], 'other')).toEqual(['peanuts', 'other'])
    expect(validateRegistration(input({ foodAllergies: ['peanuts', 'other'], otherAllergies: 'Sesame oil' }))).toBeNull()
  })

  it('requires details when Other is selected and keeps no-known-allergies exclusive', () => {
    expect(validateRegistration(input({ foodAllergies: ['other'] }))).toBe('otherAllergies')
    expect(validateRegistration(input({ foodAllergies: ['none'], otherAllergies: 'Sesame oil' }))).toBe('allergies')
  })

  it('clears food-allergy data for a non-attending guest', () => {
    const result = normaliseForSubmission(input({ attendanceStatus: 'not_attending', foodAllergies: ['peanuts'], otherAllergies: 'Peanut oil' }))
    expect(result.food_allergies).toEqual([])
    expect(result.other_allergies).toBeNull()
  })
})
