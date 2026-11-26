import { describe, it, expect } from 'vitest'
import { ACCENTS, SURFACES, getAccent, getScanlines, getSurface } from './prefs'

describe('theme catalogues', () => {
  it('offers eight distinct accents', () => {
    expect(ACCENTS).toHaveLength(8)
    expect(new Set(ACCENTS.map((a) => a.key)).size).toBe(8)
    expect(ACCENTS.every((a) => /^#[0-9a-f]{6}$/i.test(a.color))).toBe(true)
  })

  it('offers five complete surfaces', () => {
    expect(SURFACES).toHaveLength(5)
    expect(new Set(SURFACES.map((s) => s.key)).size).toBe(5)
    for (const surface of SURFACES) {
      for (const value of Object.values(surface.vars)) {
        expect(value).toMatch(/^#[0-9a-f]{6}$/i)
      }
    }
  })
})

describe('theme defaults without storage', () => {
  it('falls back to noir surfaces, cyan accent and scanlines on', () => {
    expect(getSurface()).toBe('noir')
    expect(getAccent()).toBe('cyan')
    expect(getScanlines()).toBe(true)
  })
})
