import { createContext, useContext } from 'react'

/** The "Draw on map" work in progress, kept by the portal layout so it survives page changes. */
export const DrawDraftContext = createContext(null)

/** @returns {{ draft: { fields: object[] }, dispatch: Function, meta: { name: string|null, sourceId: string|null }, setMeta: Function }} */
export function useDrawDraft() {
  const value = useContext(DrawDraftContext)
  if (!value) throw new Error('useDrawDraft must be used inside <DrawDraftProvider>.')
  return value
}
