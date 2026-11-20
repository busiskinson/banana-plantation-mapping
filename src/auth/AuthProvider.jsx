import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getSupabase } from '../lib/supabase.js'
import { AuthContext } from './AuthContext.js'

/**
 * Keeps the Supabase session and the user's profile (role) in React state.
 * The session persists in localStorage, so reloading a portal page keeps you signed in.
 */
export default function AuthProvider({ children }) {
  const supabase = getSupabase()
  const [state, setState] = useState({ status: supabase ? 'loading' : 'signedOut', user: null, profile: null, profileError: null })
  const userRef = useRef(null)

  const loadProfile = useCallback(
    async (user) => {
      userRef.current = user
      if (!user) {
        setState({ status: 'signedOut', user: null, profile: null, profileError: null })
        return
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, active, must_change_password')
        .eq('id', user.id)
        .maybeSingle()
      if (error) {
        // Distinguish "could not load" from "no role yet" so the user isn't told to wait for an admin.
        setState({ status: 'signedIn', user, profile: null, profileError: error.message })
        return
      }
      setState({
        status: 'signedIn',
        user,
        profile: data ?? { id: user.id, full_name: null, role: null, active: true, must_change_password: false },
        profileError: null,
      })
    },
    [supabase],
  )

  const refreshProfile = useCallback(() => loadProfile(userRef.current), [loadProfile])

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
    setState({ status: 'signedOut', user: null, profile: null, profileError: null })
  }, [supabase])

  const value = useMemo(() => ({ ...state, signIn, signOut, refreshProfile }), [state, signIn, signOut, refreshProfile])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
