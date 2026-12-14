/**
 * Formatage des nombres à la française (virgule décimale, signe moins typographique).
 */

/** 56,7 — kilos (ou toute valeur) avec au plus `d` décimales. */
export const kg = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 })

/** +0,3 / −0,2 / ±0 — variation signée. */
export const signed = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toLocaleString('fr-FR', { maximumFractionDigits: d })}`

/** Durée de repos : « 90 s » ou « 2:30 ». */
export function fmtRest(sec: number): string {
  return sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : `${sec} s`
}
