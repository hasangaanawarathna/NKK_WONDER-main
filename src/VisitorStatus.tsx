import { useCallback, useEffect, useRef, useState } from 'react'
import { Users } from 'lucide-react'
import { hotelConfig } from './config'
import { supabase } from './lib/supabase'
import type { Translation } from './i18n'

function visitorId() { const key = 'nkk-visitor-id'; const saved = sessionStorage.getItem(key); if (saved) return saved; const id = crypto.randomUUID(); sessionStorage.setItem(key, id); return id }

export default function VisitorStatus({ t }: { t: Translation }) {
  const id = useRef(visitorId())
  const [online, setOnline] = useState<number | null>(null)
  const heartbeat = useCallback(async () => { if (!supabase || document.visibilityState !== 'visible') return; await supabase.rpc('heartbeat_visitor', { visitor: id.current }); const { data } = await supabase.rpc('online_visitor_count'); if (typeof data === 'number') setOnline(data) }, [])
  useEffect(() => { const client = supabase; if (!client) return; const leave = () => { void client.rpc('leave_visitor', { visitor: id.current }) }; const visible = () => void heartbeat(); void heartbeat(); const timer = window.setInterval(() => void heartbeat(), hotelConfig.presence.heartbeatMs); document.addEventListener('visibilitychange', visible); window.addEventListener('pagehide', leave); return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', visible); window.removeEventListener('pagehide', leave) } }, [heartbeat])
  if (!supabase) return null
  return <aside className="visitor-status" aria-live="polite"><Users aria-hidden="true" /><strong>{online ?? '—'}</strong><span>{t.visitor.active}<small>{t.visitor.note}</small></span></aside>
}
