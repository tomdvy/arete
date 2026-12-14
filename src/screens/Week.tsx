/**
 * Ma semaine : emploi du temps (créneaux pris), mode semaine chargée,
 * proposition automatique des 3 séances avec un jour de repos entre deux.
 */
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import * as A from '../core/actions'
import { addDays, DAY_SHORT, formatDayMonth, formatShort, today, weekDays, weekStart } from '../core/dates'
import { assignTypes, emptySchedule, planWeek, SLOT_LABEL, SLOTS } from '../core/planner'
import type { PlannedSession } from '../core/types'
import { useClock } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Button, Segmented, Sheet, Switch } from '../ui/kit'

export function WeekSheet() {
  const sheet = useUI((s) => s.sheet)
  const { closeSheet, toast } = useUI()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const open = sheet?.id === 'week'
  const [which, setWhich] = useState<'this' | 'next'>('this')
  useEffect(() => { if (open) setWhich('this') }, [open])

  // Horloge partagée (une mise à jour par minute) : rendu pur, calculs mémorisés.
  const now = useClock()
  const date = today(now)
  const monday = which === 'this' ? weekStart(date) : addDays(weekStart(date), 7)
  const schedule = data.schedules[monday] ?? emptySchedule(monday)
  const days = weekDays(monday)
  const doneDates = new Set(data.workouts.map((w) => w.date))
  const from = which === 'this' ? date : monday

  // Calcul léger (7 jours × 3 créneaux) : inutile de le mémoriser.
  const proposal = planWeek({
    weekStart: monday,
    busy: schedule.busy,
    doneDates: data.workouts.map((w) => w.date),
    from,
    nowHour: from === date ? now.getHours() : 0,
    defaultDays: data.profile.defaultDays,
    preferredSlot: data.profile.preferredSlot,
  })

  const planned = assignTypes(schedule.planned.filter((p) => p.date >= from && !doneDates.has(p.date)), data.workouts)
  const plannedKey = (d: string, s: string) => planned.find((p) => p.date === d && p.slot === s)
  const samePlan = JSON.stringify(proposal.sessions) === JSON.stringify(schedule.planned.filter((p) => p.date >= from && !doneDates.has(p.date)))

  const applyPlan = (sessions: PlannedSession[]) => {
    // On garde les séances déjà faites dans le planning (elles comptent pour le repos).
    const kept = schedule.planned.filter((p) => p.date < from || doneDates.has(p.date))
    apply((x) => A.applyPlan(x, monday, [...kept, ...sessions]))
    toast('Planning enregistré', 'calendar')
  }

  return (
    <Sheet open={open} onClose={closeSheet} title="Ma semaine">
      <Segmented id="which" value={which} onChange={setWhich} options={[{ value: 'this', label: 'Cette semaine' }, { value: 'next', label: 'Semaine prochaine' }]} />

      <div className="row between">
        <div className="grow">
          <div style={{ fontWeight: 650 }}>Semaine chargée</div>
          <div className="tiny muted">Partiels, projet de groupe : séances de ~35 min, exercices principaux. Elles comptent pour la série.</div>
        </div>
        <Switch on={schedule.heavyWeek} label="Semaine chargée" onChange={(v) => apply((x) => A.updateSchedule(x, monday, { heavyWeek: v }))} />
      </div>

      <div>
        <div className="row between" style={{ marginBottom: 8 }}>
          <span className="eyebrow">Tes indisponibilités</span>
          <span className="tiny muted">Touche un créneau pris</span>
        </div>
        <div className="week-grid" role="grid">
          <span />
          {SLOTS.map((s) => <span key={s} className="week-head">{SLOT_LABEL[s]}</span>)}
          {days.map((day, i) => {
            const past = day < from
            return [
              <span key={`${day}-l`} className={`week-day ${day === date ? 'today' : ''}`}>
                {DAY_SHORT[i]} <small className="muted">{formatDayMonth(day).split(' ')[0]}</small>
                {doneDates.has(day) && <Icon name="check" size={13} weight={2.6} style={{ color: 'var(--gold)', marginLeft: 3 }} />}
              </span>,
              ...SLOTS.map((slot) => {
                const busy = schedule.busy[i][slot]
                const p = plannedKey(day, slot)
                return (
                  <motion.button
                    key={`${day}-${slot}`}
                    whileTap={{ scale: 0.92 }}
                    className={`week-cell ${busy ? 'busy' : ''} ${p ? 'planned' : ''} ${past ? 'past' : ''}`}
                    disabled={past}
                    onClick={() => apply((x) => A.toggleBusy(x, monday, i, slot))}
                    aria-label={`${DAY_SHORT[i]} ${SLOT_LABEL[slot]} : ${busy ? 'pris' : 'libre'}${p ? `, séance ${p.type}` : ''}`}
                  >
                    {p ? <span className="engraved" style={{ letterSpacing: 0 }}>{p.type}</span> : busy ? 'Pris' : ''}
                  </motion.button>
                )
              }),
            ]
          })}
        </div>
      </div>

      <div className="panel tight" style={{ boxShadow: 'none' }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Proposition</div>
        {proposal.done >= 3 ? (
          <p className="small">Semaine complète. Rien à planifier.</p>
        ) : proposal.sessions.length === 0 ? (
          <p className="small muted">Aucun créneau possible avec un jour de repos. Active la semaine chargée ou pose une Trêve olympique.</p>
        ) : (
          <>
            <ul className="plan-list">
              {assignTypes(proposal.sessions, data.workouts).map((s) => (
                <li key={s.date}><span className="type-badge" style={{ width: 28, height: 28, fontSize: 13 }}>{s.type}</span> {formatShort(s.date)} · {SLOT_LABEL[s.slot].toLowerCase()}</li>
              ))}
            </ul>
            {proposal.missing > 0 && (
              <p className="tiny muted" style={{ marginTop: 8 }}>
                Il manque {proposal.missing} séance{proposal.missing > 1 ? 's' : ''} pour garder un jour de repos entre deux. Pas grave : une semaine à {proposal.done + proposal.sessions.length} séances reste utile.
              </p>
            )}
            <div className="row wrap" style={{ marginTop: 12 }}>
              <Button variant={samePlan ? 'ghost' : 'primary'} icon="check" onClick={() => applyPlan(proposal.sessions)} disabled={samePlan}>
                {samePlan ? 'Planning à jour' : 'Appliquer'}
              </Button>
              {proposal.backToBack && (
                <Button variant="quiet" onClick={() => applyPlan(proposal.backToBack!)}>Caser les 3 (jours consécutifs)</Button>
              )}
            </div>
          </>
        )}
      </div>
    </Sheet>
  )
}
