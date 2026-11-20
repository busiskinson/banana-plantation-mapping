import { useCallback, useEffect, useMemo, useState } from 'react'
import { getSupabase } from '../lib/supabase.js'
import { AuthContext } from './AuthContext.js'

/**
 * Keeps the Supabase session and the user's profile (role) in React state.
 * The session persists in localStorage, so reloading a portal page keeps you signed in.
 */
export default function AuthProvider({ children }) {
  const supabase = getSupabase()
  const [state, setState] = useState({ status: supabase ? 'loading' : 'signedOut', user: null, profile: null })

  const loadProfile = useCallback(
    async (user) => {
      if (!user) {
        setState({ status: 'signedOut', user: null, profile: null })
        return
      }
      const { data } = await supabase.from('profiles').select('id, full_name, role').eq('id', user.id).maybeSingle()
      setState({ status: 'signedIn', user, profile: data ?? { id: user.id, full_name: null, role: null } })
    },
    [supabase],
  )

  useEffect(() => {
    if (!supabase) return undefined
    let alive = true
    supabase.auth.getSession().then(({ data }) => alive && loadProfile(data.session?.user ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer: Supabase recommends not awaiting other calls inside this callback.
      setTimeout(() => alive && loadProfile(session?.user ?? null), 0)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [supabase, loadProfile])

  const signIn = useCallback(
    async (email, password) => {
      if (!supabase) return { error: 'The portal is not configured.' }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return error ? { error: error.message } : {}
    },
    [supabase],
  )

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut()
    setState({ status: 'signedOut', user: null, profile: null })
  }, [supabase])

  const value = useMemo(() => ({ ...state, signIn, signOut }), [state, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
