import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
}
const allergyKeys = new Set(['none', 'peanuts', 'treeNuts', 'milk', 'eggs', 'wheat', 'shrimp', 'crab', 'buckwheat', 'soybeans', 'fish', 'other'])
const statuses = new Set(['attending', 'not_attending'])
const languages = new Set(['ja', 'en'])
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const clean = (value: unknown) => typeof value === 'string' ? value.trim().replace(/\s{2,}/g, ' ') : ''
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: corsHeaders })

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
  if (!url || !serviceRole) return reply(503, { error: 'Registration service is not configured.' })
  let payload: Record<string, unknown>
  try { payload = await request.json() } catch { return reply(400, { error: 'Invalid request.' }) }
  const guestName = clean(payload.guest_name)
  const attendanceStatus = clean(payload.attendance_status)
  const foodAllergies = Array.isArray(payload.food_allergies) ? [...new Set(payload.food_allergies.filter((item): item is string => typeof item === 'string'))] : []
  const otherAllergies = clean(payload.other_allergies)
  const comments = clean(payload.comments)
  const language = clean(payload.language)
  const submissionToken = clean(payload.submission_token)
  if (!guestName || guestName.length > 100 || !statuses.has(attendanceStatus) || comments.length > 500 || otherAllergies.length > 500 || !languages.has(language) || !uuidPattern.test(submissionToken)) return reply(400, { error: 'Invalid registration.' })
  if (foodAllergies.some(item => !allergyKeys.has(item)) || (attendanceStatus === 'not_attending' && (foodAllergies.length || otherAllergies)) || (attendanceStatus === 'attending' && (!foodAllergies.length || (foodAllergies.includes('none') && foodAllergies.length > 1) || (foodAllergies.includes('other') && !otherAllergies) || (!foodAllergies.includes('other') && otherAllergies)))) return reply(400, { error: 'Invalid allergy response.' })

  const admin = createClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } })
  // Idempotency allows a guest to retry a failed network response without creating a second RSVP.
  const existing = await admin.from('guest_registrations').select('id, guest_code').eq('submission_token', submissionToken).maybeSingle()
  if (existing.data?.id && existing.data.guest_code) return reply(200, { id: existing.data.id, guest_code: existing.data.guest_code, duplicate: true })

  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const fingerprint = await hash(`${ip}|${request.headers.get('user-agent') || 'unknown'}`)
  const rate = await admin.rpc('consume_registration_rate_limit', { p_identifier: fingerprint })
  if (rate.error || rate.data !== true) return reply(429, { error: 'Please wait before trying again.' })
  // Guest ID assignment and same-token idempotency run inside one database
  // transaction. The browser never generates or looks up Guest IDs itself.
  const inserted = await admin.rpc('create_guest_registration', {
    p_guest_name: guestName,
    p_attendance_status: attendanceStatus,
    p_food_allergies: attendanceStatus === 'attending' ? foodAllergies : [],
    p_other_allergies: attendanceStatus === 'attending' && foodAllergies.includes('other') ? otherAllergies : null,
    p_comments: comments || null,
    p_language: language,
    p_submission_token: submissionToken,
  }).single()
  if (inserted.error || !inserted.data?.id || !inserted.data?.guest_code) return reply(500, { error: 'Could not save registration.' })
  return reply(inserted.data.duplicate ? 200 : 201, { id: inserted.data.id, guest_code: inserted.data.guest_code, duplicate: inserted.data.duplicate === true })
})
