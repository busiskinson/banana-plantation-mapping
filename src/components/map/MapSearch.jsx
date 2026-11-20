import { useId, useMemo, useState } from 'react'
import { MapPin, Search, Sprout } from 'lucide-react'
import { searchMap } from '../../services/map-service.js'

/**
 * Search barangays and plantation codes.
 * @param {{ data: { barangays?: object, plantations?: object }, onSelect: (result: object) => void }} props
 */
export default function MapSearch({ data, onSelect }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listId = useId()
  const results = useMemo(() => searchMap(query, data), [query, data])
  const trimmed = query.trim()
  const showList = trimmed.length >= 2

  const choose = (r) => {
    if (!r) return
    onSelect(r)
    setQuery('')
    setActive(0)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      choose(results[active])
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Escape') {
      setQuery('')
    }
  }

  return (
    <div className="map-search">
      <label className="map-search__field">
        <Search size={16} aria-hidden="true" />
        <span className="visually-hidden">Search barangay or plantation ID</span>
        <input
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          placeholder="Search barangay or plantation ID"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
        />
      </label>
      {showList && (
        <ul id={listId} role="listbox" className="map-search__results" aria-label="Search results">
          {results.length === 0 ? (
            <li className="map-search__empty" role="presentation">
              No barangay or plantation matches "{trimmed}"
            </li>
          ) : (
            results.map((r, i) => (
              <li
                key={`${r.type}-${r.id}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className="map-search__option"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r)}
              >
                {r.type === 'barangay' ? (
                  <MapPin size={14} aria-hidden="true" />
                ) : (
                  <Sprout size={14} aria-hidden="true" />
                )}
                <span className={r.type === 'plantation' ? 'mono' : undefined}>{r.label}</span>
                <span className="map-search__type">{r.type === 'barangay' ? 'Barangay' : 'Sample plantation'}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
