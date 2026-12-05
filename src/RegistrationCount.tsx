import { useCallback, useEffect, useState } from 'react'
import { LoaderCircle, UsersRound, WifiOff } from 'lucide-react'
import { supabase } from './lib/supabase'
import type { Translation } from './i18n'

type CountState = { state: 'loading' } | { state: 'ready'; count: number } | { state: 'unavailable' }

export default function RegistrationCount({ t }: { t: Translation }) {
  const [count, setCount] = useState<CountState>({ state: 'loading' })

  const refresh = useCallback(async () => {
    if (!supabase) { setCount({ state: 'unavailable' }); return }
    const { data, error } = await supabase.rpc('public_registration_count')
    if (error || typeof data !== 'number' || data < 0) { setCount({ state: 'unavailable' }); return }
    setCount({ state: 'ready', count: data })
  }, [])

  useEffect(() => {
    void refresh()
    const refreshAfterRegistration = () => void refresh()
    window.addEventListener('nkk-registration-created', refreshAfterRegistration)
    const timer = window.setInterval(() => void refresh(), 60_000)
    return () => {
      window.removeEventListener('nkk-registration-created', refreshAfterRegistration)
      window.clearInterval(timer)
    }
  }, [refresh])

  return <aside className="registration-count" aria-live="polite" aria-label={t.registrationCount.label}>
    <span className="registration-count-icon">{count.state === 'loading' ? <LoaderCircle className="is-spinning" /> : count.state === 'unavailable' ? <WifiOff /> : <UsersRound />}</span>
    <span className="registration-count-copy"><small>{t.registrationCount.label}</small><b>{count.state === 'ready' ? <span key={count.count} className="registration-count-number">{count.count}</span> : count.state === 'loading' ? t.registrationCount.loading : t.registrationCount.unavailable}</b></span>
  </aside>
}
