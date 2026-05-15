import { useState, useCallback } from 'react'

const KEY = 'gov-jobs-favorites'

function load() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')) }
  catch { return new Set() }
}

function save(set) {
  localStorage.setItem(KEY, JSON.stringify([...set]))
}

export function useFavorites() {
  const [favorites, setFavorites] = useState(load)

  const toggle = useCallback((id) => {
    setFavorites(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      save(next)
      return next
    })
  }, [])

  const isFav = useCallback((id) => favorites.has(id), [favorites])

  return { favorites, toggle, isFav }
}
