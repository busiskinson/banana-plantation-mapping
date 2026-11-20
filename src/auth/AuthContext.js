import { createContext } from 'react'

/**
 * @typedef {{ id: string, full_name: string | null, role: 'agriculturist' | 'admin' | null }} Profile
 * @typedef {{
 *   status: 'loading' | 'signedOut' | 'signedIn',
 *   user: { id: string, email?: string } | null,
 *   profile: Profile | null,
 *   signIn: (email: string, password: string) => Promise<{ error?: string }>,
 *   signOut: () => Promise<void>,
 * }} AuthValue
 */

/** Default = signed out (used when no provider is mounted, e.g. public pages in tests). */
export const AuthContext = createContext(
  /** @type {AuthValue} */ ({
    status: 'signedOut',
    user: null,
    profile: null,
    signIn: async () => ({ error: 'The portal is not configured.' }),
    signOut: async () => {},
  }),
)
