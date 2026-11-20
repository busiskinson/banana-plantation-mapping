import { getDataMode } from '../config/dataSource.js'
import { mockAdapter } from './adapters/mock-adapter.js'
import { supabaseAdapter } from './adapters/supabase-adapter.js'

/**
 * Both adapters return the same shapes; every record/feature carries `status` and `is_demo`.
 * @param {'mock' | 'supabase'} [mode]
 */
export function getAdapter(mode = getDataMode()) {
  return mode === 'supabase' ? supabaseAdapter : mockAdapter
}
