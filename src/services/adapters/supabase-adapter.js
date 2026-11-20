// Supabase adapter — implemented in Plan 2 (database, auth, approval workflow).
const notReady = async () => {
  throw new Error('Supabase mode is not set up yet (Plan 2).')
}

export const supabaseAdapter = {
  getBoundaries: notReady,
  getPublicPlantations: notReady,
  getSummaryStats: notReady,
}
