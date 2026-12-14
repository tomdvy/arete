import { it } from 'vitest'
import { addDays } from '../dates'
import { computeXP, rankState, trialStats } from '../xp'
import { PROFILES, simulate } from './simulate'

it.skipIf(!process.env.CALIBRATE)('calibration des rangs', () => {
  for (const [name, p] of Object.entries(PROFILES)) {
    const weeks = 220
    const data = simulate(p, weeks)
    const end = addDays('2027-01-04', weeks * 7 - 1)
    const xp = computeXP(data, end)
    let cum = 0
    let lastLabel = ''
    const lines: string[] = []
    xp.weeks.forEach((wk, i) => {
      cum += wk.total
      const date = addDays(wk.weekStart, 6)
      const sub = { ...data, workouts: data.workouts.filter((w) => w.date <= date), stages: data.stages.filter((s) => s.date <= date), truces: data.truces.filter((t) => t <= date) }
      const rs = rankState(cum, trialStats(sub, date))
      if (rs.tier.label !== lastLabel) { lines.push(`  sem ${String(i + 1).padStart(3)} (${(i / 4.33).toFixed(1)} mois) → ${rs.tier.label}  [${cum} XP]`); lastLabel = rs.tier.label }
    })
    const avg = Math.round(xp.total / weeks)
    console.log(`\n${name} : ${xp.total} XP en ${weeks} sem (moy ${avg}/sem)\n${lines.join('\n')}`)
  }
})
