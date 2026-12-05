import { describe, expect, it } from 'vitest'
import { normaliseForSubmission, toggleAllergy, validateRegistration, type RegistrationInput } from './registration'

const input = (overrides: Partial<RegistrationInput> = {}): RegistrationInput => ({
  guestName: '山田 花子', attendanceStatus: 'attending', foodAllergies: ['none'], otherAllergies: '', comments: '', language: 'ja', submissionToken: '16d26013-9a34-4fed-b965-c4e5414fb623', ...overrides,
})

describe('allergy selection', () => {
  it('keeps no-known-allergies mutually exclusive', () => {
    expect(toggleAllergy(['peanuts'], 'none')).toEqual(['none'])
    expect(toggleAllergy(['none'], 'milk')).toEqual(['milk'])
  })
})

describe('RSVP validation and normalization', () => {
  it('requires an explicit attendance choice and allergy response when attending', () => {
    expect(validateRegistration(input({ attendanceStatus: '' }))).toBe('attendance')
    expect(validateRegistration(input({ foodAllergies: [] }))).toBe('allergies')
  })

  it('clears food-allergy data for a non-attending guest', () => {
    const result = normaliseForSubmission(input({ attendanceStatus: 'not_attending', foodAllergies: ['peanuts'], otherAllergies: 'detail' }))
    expect(result.food_allergies).toEqual([])
    expect(result.other_allergies).toBeNull()
  })

  it('requires a detail when Other is selected', () => {
    expect(validateRegistration(input({ foodAllergies: ['other'] }))).toBe('other')
  })
})
