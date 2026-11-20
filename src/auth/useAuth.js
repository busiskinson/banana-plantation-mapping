import { useContext } from 'react'
import { AuthContext } from './AuthContext.js'

/** @returns {import('./AuthContext.js').AuthValue} */
export default function useAuth() {
  return useContext(AuthContext)
}
