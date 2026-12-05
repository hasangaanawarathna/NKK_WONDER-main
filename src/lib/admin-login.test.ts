import { describe, expect, it } from 'vitest'
import { classifyAdminLoginError } from './admin-login'

describe('administrator login errors', () => {
  it('distinguishes a rate limit from incorrect credentials', () => {
    expect(classifyAdminLoginError(429, false)).toBe('rateLimited')
    expect(classifyAdminLoginError(401, false)).toBe('invalidLogin')
  })

  it('distinguishes network failures from server failures', () => {
    expect(classifyAdminLoginError(undefined, true)).toBe('networkError')
    expect(classifyAdminLoginError(503, false)).toBe('loginUnavailable')
  })
})
