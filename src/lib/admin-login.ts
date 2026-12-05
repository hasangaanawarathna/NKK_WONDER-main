export type AdminLoginError = 'invalidLogin' | 'rateLimited' | 'networkError' | 'loginUnavailable'

export function classifyAdminLoginError(status: number | undefined, networkFailure: boolean): AdminLoginError {
  if (status === 429) return 'rateLimited'
  if (status === 401) return 'invalidLogin'
  if (networkFailure) return 'networkError'
  return 'loginUnavailable'
}
