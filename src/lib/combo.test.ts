import { describe, it, expect } from 'vitest'
import { comboBonus, awardedXp } from './combo'

describe('comboBonus', () => {
  it('starts on the second consecutive completion', () => {
    expect(comboBonus(0)).toBe(0)
    expect(comboBonus(1)).toBe(5)
    expect(comboBonus(9)).toBe(5)
  })
})

describe('awardedXp', () => {
  it('adds the combo bonus to the task xp', () => {
    expect(awardedXp(10, 0)).toBe(10)
    expect(awardedXp(10, 1)).toBe(15)
  })
})
