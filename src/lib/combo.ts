export const COMBO_BONUS = 5

export function comboBonus(combo: number): number {
  return combo >= 1 ? COMBO_BONUS : 0
}

export function awardedXp(baseXp: number, combo: number): number {
  return baseXp + comboBonus(combo)
}
