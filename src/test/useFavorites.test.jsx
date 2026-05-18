import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useFavorites } from '../hooks/useFavorites'

beforeEach(() => {
  localStorage.clear()
})

describe('useFavorites', () => {
  it('starts with empty favorites', () => {
    const { result } = renderHook(() => useFavorites())
    expect(result.current.favorites.size).toBe(0)
  })

  it('isFav returns false for unknown id', () => {
    const { result } = renderHook(() => useFavorites())
    expect(result.current.isFav(99)).toBe(false)
  })

  it('toggle adds job id to favorites', () => {
    const { result } = renderHook(() => useFavorites())
    act(() => result.current.toggle(1))
    expect(result.current.isFav(1)).toBe(true)
  })

  it('toggle removes job id if already present', () => {
    const { result } = renderHook(() => useFavorites())
    act(() => result.current.toggle(1))
    act(() => result.current.toggle(1))
    expect(result.current.isFav(1)).toBe(false)
  })

  it('can hold multiple favorites', () => {
    const { result } = renderHook(() => useFavorites())
    act(() => { result.current.toggle(1); result.current.toggle(2); result.current.toggle(3) })
    expect(result.current.favorites.size).toBe(3)
  })

  it('persists to localStorage on toggle', () => {
    const { result } = renderHook(() => useFavorites())
    act(() => result.current.toggle(5))
    const stored = JSON.parse(localStorage.getItem('gov-jobs-favorites'))
    expect(stored).toContain(5)
  })

  it('removes correctly from localStorage', () => {
    const { result } = renderHook(() => useFavorites())
    act(() => result.current.toggle(5))
    act(() => result.current.toggle(5))
    const stored = JSON.parse(localStorage.getItem('gov-jobs-favorites'))
    expect(stored).not.toContain(5)
  })
})
