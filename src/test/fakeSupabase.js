// Minimal stand-in for the Supabase client used by service tests.
// Tables resolve to { data, error }; every chain method (select, eq, order, in, ...) is recorded.

/**
 * @param {{ tables?: Record<string, {data?: any, error?: {message: string}}>,
 *           rpc?: Record<string, {data?: any, error?: {message: string}}>,
 *           userId?: string,
 *           upload?: {data?: any, error?: {message: string}} }} config
 */
export function fakeSupabase({ tables = {}, rpc = {}, userId = 'user-1', upload = { data: {}, error: null } } = {}) {
  const calls = { from: [], rpc: [], upload: [] }

  const builder = (table) => {
    const record = { table, chain: [] }
    calls.from.push(record)
    // A table entry may be a function of the recorded chain (e.g. to return different pages per .range()).
    const result = () => {
      const entry = typeof tables[table] === 'function' ? tables[table](record.chain) : tables[table]
      return Promise.resolve({ data: null, error: null, ...entry })
    }
    const proxy = new Proxy(
      {},
      {
        get(_t, prop) {
          if (prop === 'then') return (resolve, reject) => result().then(resolve, reject)
          return (...args) => {
            record.chain.push([prop, ...args])
            return proxy
          }
        },
      },
    )
    return proxy
  }

  return {
    calls,
    from: (table) => builder(table),
    rpc: (name, args) => {
      calls.rpc.push([name, args])
      return Promise.resolve({ data: null, error: null, ...rpc[name] })
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: userId } }, error: null }) },
    storage: {
      from: (bucket) => ({
        upload: (path, file) => {
          calls.upload.push([bucket, path, file])
          return Promise.resolve(upload)
        },
      }),
    },
  }
}
