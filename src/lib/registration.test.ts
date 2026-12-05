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
    expect(toggleAllergy(['none'], 'eggs')).toEqual(['eggs'])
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

  it('requires a description when Other is selected', () => {
    expect(validateRegistration(input({ foodAllergies: ['other'] }))).toBe('otherAllergies')
    expect(validateRegistration(input({ foodAllergies: ['other'], otherAllergies: 'Sesame oil' }))).toBeNull()
  })

  it('clears food-allergy data for a non-attending guest', () => {
    const result = normaliseForSubmission(input({ attendanceStatus: 'not_attending', foodAllergies: ['peanuts'], otherAllergies: 'Peanut oil' }))
    expect(result.food_allergies).toEqual([])
    expect(result.other_allergies).toBeNull()
  })
})
