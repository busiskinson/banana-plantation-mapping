import { useEffect, useMemo, useReducer, useState } from 'react'
import { draftReducer } from '../lib/draw/drawDraft.js'
import { DrawDraftContext } from './drawDraftContext.js'

const EMPTY_META = { name: null, sourceId: null }

/**
 * Holds the drawn fields for the whole portal session: switching tabs or visiting another portal
 * page keeps them. Signing out unmounts the portal and discards them.
 */
export default function DrawDraftProvider({ children }) {
  const [draft, dispatch] = useReducer(draftReducer, { fields: [] })
  const [meta, setMeta] = useState(EMPTY_META)
  const unsaved = draft.fields.length > 0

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
