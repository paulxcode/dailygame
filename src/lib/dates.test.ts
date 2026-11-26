import { describe, it, expect } from 'vitest'
import { shiftISO, mondayISO } from './dates'

describe('shiftISO', () => {
  it('shifts across month and year boundaries', () => {
    const jan1 = new Date(2026, 0, 1)
    expect(shiftISO(-1, jan1)).toBe('2025-12-31')
    expect(shiftISO(31, jan1)).toBe('2026-02-01')
  })
})

describe('mondayISO', () => {
  it('returns the Monday of the same week', () => {
    expect(mondayISO(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(mondayISO(new Date(2026, 0, 7))).toBe('2026-01-05')
    expect(mondayISO(new Date(2026, 0, 11))).toBe('2026-01-05')
  })
})
