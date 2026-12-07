/**
 * The URL of a file in public/, under the site's base path (Vite's BASE_URL).
 * The site works at the domain root (Vercel) and also if it is ever served from a sub-path.
 */
export function asset(path, base = import.meta.env.BASE_URL) {
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}
