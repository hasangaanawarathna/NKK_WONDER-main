import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
}

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders })

async function hash(value: string) {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return reply(405, { error: 'Method not allowed.' })

  const url = Deno.env.get('SUPABASE_URL')
  const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const adminEmail = Deno.env.get('ADMIN_LOGIN_EMAIL')?.trim()
  if (!url || !serviceRole || !adminEmail) return reply(503, { error: 'Login is not configured.' })

  let body: { username?: unknown; password?: unknown }
  try { body = await request.json() } catch { return reply(400, { error: 'Invalid request.' }) }
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (username !== 'admin' || !password || password.length > 256) {
    return reply(401, { error: 'Invalid credentials.' })
  }

  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const rateKey = await hash(`${ip}|${request.headers.get('user-agent') || 'unknown'}`)
  const service = createClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } })
  // Sign-in replaces its client's token with the user's JWT; keep RPCs on the service client.
  const authClient = createClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } })
  const rate = await service.rpc('check_admin_login_rate_limit', { p_identifier: rateKey })
  if (rate.error) return reply(503, { error: 'Login is temporarily unavailable.' })
  if (rate.data !== true) return reply(429, { error: 'Too many attempts.' })

  // The email mapping stays in the server-only Edge Function secret. The browser
  // receives only the authenticated Supabase session, never the email or password.
  const { data, error } = await authClient.auth.signInWithPassword({ email: adminEmail, password })
  if (error || !data.session) {
    if (error?.status === 429) return reply(429, { error: 'Too many attempts.' })
    if (error && error.status !== 400 && error.status !== 401) return reply(503, { error: 'Login is temporarily unavailable.' })
    const recorded = await service.rpc('record_admin_login_failure', { p_identifier: rateKey })
    if (recorded.error) return reply(503, { error: 'Login is temporarily unavailable.' })
    return reply(401, { error: 'Invalid credentials.' })
  }

  const reset = await service.rpc('reset_admin_login_rate_limit', { p_identifier: rateKey })
  if (reset.error) return reply(503, { error: 'Login is temporarily unavailable.' })

  return reply(200, {
    session: {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    },
  })
})
