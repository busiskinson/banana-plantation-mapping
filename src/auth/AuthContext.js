import { createContext } from 'react'

/**
 * @typedef {{ id: string, full_name: string | null, role: 'agriculturist' | 'admin' | null,
 *             active?: boolean, must_change_password?: boolean }} Profile
 * @typedef {{
 *   status: 'loading' | 'signedOut' | 'signedIn',
 *   user: { id: string, email?: string } | null,
 *   profile: Profile | null,
 *   profileError?: string | null,
 *   refreshProfile?: () => Promise<void>,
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
    profileError: null,
    refreshProfile: async () => {},
    signIn: async () => ({ error: 'The portal is not configured.' }),
    signOut: async () => {},
  }),
)
