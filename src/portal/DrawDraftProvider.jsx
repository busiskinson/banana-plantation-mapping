import { useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AuthContext } from '../auth/AuthContext.js'
import { draftReducer } from '../lib/draw/drawDraft.js'
import { DrawDraftContext } from './drawDraftContext.js'

const EMPTY_META = { name: null, sourceId: null }

/**
 * Holds the drawn fields for the whole signed-in session. It sits above the routes, so switching
 * tabs, visiting another portal page or the public map keeps them. Signing out discards them.
 */
export default function DrawDraftProvider({ children }) {
  const [draft, dispatch] = useReducer(draftReducer, { fields: [] })
  const [meta, setMeta] = useState(EMPTY_META)
  const unsaved = draft.fields.length > 0

  // Signing out (signed in → signed out) discards the drawing.
  const { status } = useContext(AuthContext)
  const prevStatus = useRef(status)
  useEffect(() => {
    if (prevStatus.current === 'signedIn' && status === 'signedOut') {
      dispatch({ type: 'clear' })
      // Resets the draw tab's name/source with the fields (sync with the auth state).
      // oxlint-disable-next-line react/set-state-in-effect
      setMeta(EMPTY_META)
    }
    prevStatus.current = status
  }, [status])

  // Reload / close tab / leave the site with unsubmitted fields: let the browser ask first.
  useEffect(() => {
    if (!unsaved) return undefined
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [unsaved])

  const value = useMemo(() => ({ draft, dispatch, meta, setMeta }), [draft, meta])
  return <DrawDraftContext.Provider value={value}>{children}</DrawDraftContext.Provider>
}
