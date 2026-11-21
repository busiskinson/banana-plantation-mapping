/** A file (or drawing) is demonstration data when any feature's remarks contain the word DEMO. */
export const isDemoFile = (features) => features.some((f) => /\bDEMO\b/.test(String(f.properties?.remarks ?? '')))
