import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

// Horloge simulée de Vitest 5 (vi.useFakeTimers / vi.advanceTimersByTime).
describe('useDebouncedValue', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  const render = () => renderHook(({ value }) => useDebouncedValue(value, 300), { initialProps: { value: 'a' } })

  it('AC-23 — rend la valeur initiale tout de suite, puis la nouvelle valeur 300 ms après le dernier changement seulement', () => {
    const { result, rerender } = render()
    expect(result.current).toBe('a')

    rerender({ value: 'ab' })
    act(() => { vi.advanceTimersByTime(299) })
    expect(result.current).toBe('a')

    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current).toBe('ab')
  })

  it('AC-23 — une rafale de changements à moins de 300 ms d’intervalle ne produit qu’une valeur : la dernière', () => {
    const seen: string[] = []
    const { result, rerender } = renderHook(({ value }) => {
      const debounced = useDebouncedValue(value, 300)
      if (seen.at(-1) !== debounced) seen.push(debounced)
      return debounced
    }, { initialProps: { value: 'a' } })

    for (const value of ['ab', 'abc', 'abcd']) {
      rerender({ value })
      act(() => { vi.advanceTimersByTime(200) })
    }
    expect(result.current).toBe('a')

    act(() => { vi.advanceTimersByTime(300) })
    expect(result.current).toBe('abcd')
    expect(seen).toEqual(['a', 'abcd'])
  })

  it('AC-20 — le démontage annule la temporisation en cours', () => {
    const { result, rerender, unmount } = render()
    rerender({ value: 'ab' })
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    expect(result.current).toBe('a')
  })
})
