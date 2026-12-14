/**
 * Planning : emploi du temps de la semaine (créneaux pris), semaine chargée,
 * proposition automatique des 3 matchs avec un jour de repos entre deux,
 * et bouclier pour une semaine impossible.
 */
import { motion } from 'motion/react'
import { useState } from 'react'
import * as A from '../core/actions'
import { addDays, DAY_NAMES, formatDayMonth, formatShort, weekDays, weekStart } from '../core/dates'
import { assignTypes, emptySchedule, planWeek, SLOT_LABEL, SLOTS } from '../core/planner'
import { TRUCE_EVERY, TRUCE_MAX } from '../core/streak'
import type { PlannedSession } from '../core/types'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { MODE } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Button, Card, CardHead, Segmented, Switch, Tag } from '../ui/kit'

export function Planning() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { toast, openModal } = useUI()
  const [which, setWhich] = useState<'this' | 'next'>('this')

  const date = d.date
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
    nowHour: from === date ? d.now.getHours() : 0,
    defaultDays: data.profile.defaultDays,
    preferredSlot: data.profile.preferredSlot,
  })

  const upcoming = schedule.planned.filter((p) => p.date >= from && !doneDates.has(p.date))
  const planned = assignTypes(upcoming, data.workouts)
  const plannedAt = (day: string, slot: string) => planned.find((p) => p.date === day && p.slot === slot)
  const samePlan = JSON.stringify(proposal.sessions) === JSON.stringify(upcoming)
  const missedDates = new Set(schedule.planned.filter((p) => p.date < date && !doneDates.has(p.date)).map((p) => p.date))

  const applyPlan = (sessions: PlannedSession[]) => {
    // On garde les matchs passés (joués ou manqués) : ils comptent pour le repos et pour l'elo.
    const kept = schedule.planned.filter((p) => p.date < from || doneDates.has(p.date))
    apply((x) => A.applyPlan(x, monday, [...kept, ...sessions]))
    toast('Planning enregistré', 'calendar')
  }

  const shielded = data.truces.includes(monday)

  return (
    <div className="screen grid-12">
      <div className="span-8 col-stack">
        <Card hud>
          <CardHead
            icon="calendar"
            eyebrow={`Semaine du ${formatDayMonth(monday)}`}
            title="Emploi du temps"
            action={<Segmented label="Semaine" value={which} onChange={setWhich} options={[{ value: 'this', label: 'Cette semaine' }, { value: 'next', label: 'Semaine prochaine' }]} />}
          />
          <p className="small faint" style={{ marginBottom: 14 }}>Clique les créneaux où tu n’es pas libre (cours, partiels, projet). Les matchs se placent autour, avec un jour de repos entre deux.</p>
          <div className="planner" role="grid" aria-label="Disponibilités de la semaine">
            <span />
            {days.map((day, i) => (
              <span key={day} className={`planner-day ${day === date ? 'today' : ''}`}>
                <b>{DAY_NAMES[i]}</b>
                <small className="num">{formatDayMonth(day).split(' ')[0]}</small>
                {doneDates.has(day) && <Tag tone="win" icon="check">Joué</Tag>}
                {missedDates.has(day) && <Tag tone="loss">Manqué</Tag>}
              </span>
            ))}
            {SLOTS.map((slot) => [
              <span key={`${slot}-l`} className="planner-slot">{SLOT_LABEL[slot]}</span>,
              ...days.map((day, i) => {
                const busy = schedule.busy[i][slot]
                const p = plannedAt(day, slot)
                const past = day < from
                return (
                  <motion.button
                    key={`${day}-${slot}`}
                    whileTap={{ scale: 0.95 }}
                    className={`planner-cell ${busy ? 'busy' : ''} ${p ? 'planned' : ''} ${past ? 'past' : ''}`}
                    disabled={past}
                    onClick={() => apply((x) => A.toggleBusy(x, monday, i, slot))}
                    aria-label={`${DAY_NAMES[i]} ${SLOT_LABEL[slot]} : ${busy ? 'pris' : 'libre'}${p ? `, match ${p.type}` : ''}`}
                  >
                    {p ? <><span className="mode-pill">{p.type}</span><span className="tiny">{MODE[p.type].name}</span></> : busy ? <span className="tiny">Pris</span> : null}
                  </motion.button>
                )
              }),
            ])}
          </div>
          <div className="row tiny faint" style={{ gap: 16, marginTop: 12 }}>
            <span className="row" style={{ gap: 6 }}><i className="legend planned" /> Match prévu</span>
            <span className="row" style={{ gap: 6 }}><i className="legend busy" /> Créneau pris</span>
            <span className="row" style={{ gap: 6 }}><i className="legend" /> Libre</span>
          </div>
        </Card>
      </div>

      <div className="span-4 col-stack">
        <Card tone="accent" delay={0.05}>
          <CardHead icon="sparkle" eyebrow="Proposition" title={proposal.done >= 3 ? 'Semaine complète' : `${proposal.sessions.length} match${proposal.sessions.length > 1 ? 's' : ''} à placer`} />
          {proposal.done >= 3 ? (
            <p className="small muted">Les 3 matchs sont joués. Rien à planifier : récupère.</p>
          ) : proposal.sessions.length === 0 ? (
            <p className="small muted">Aucun créneau possible avec un jour de repos. Active la semaine chargée ou utilise un bouclier.</p>
          ) : (
            <>
              <ul className="plan-list">
                {assignTypes(proposal.sessions, data.workouts).map((s) => (
                  <li key={s.date}><span className="mode-pill">{s.type}</span><span className="grow">{formatShort(s.date)}</span><span className="faint small">{SLOT_LABEL[s.slot].toLowerCase()}</span></li>
                ))}
              </ul>
              {proposal.missing > 0 && (
                <p className="tiny faint" style={{ marginTop: 8 }}>
                  Il manque {proposal.missing} match{proposal.missing > 1 ? 's' : ''} pour garder un jour de repos entre deux. Une semaine à {proposal.done + proposal.sessions.length} matchs reste utile.
                </p>
              )}
              <div className="row wrap" style={{ marginTop: 12 }}>
                <Button variant={samePlan ? 'ghost' : 'primary'} icon="check" onClick={() => applyPlan(proposal.sessions)} disabled={samePlan}>
                  {samePlan ? 'Planning à jour' : 'Appliquer'}
                </Button>
                {proposal.backToBack && <Button variant="quiet" onClick={() => applyPlan(proposal.backToBack!)}>Caser les 3 (jours consécutifs)</Button>}
              </div>
            </>
          )}
        </Card>

        <Card delay={0.1}>
          <div className="row between top">
            <div className="grow">
              <div className="eyebrow">Semaine chargée</div>
              <h3 className="card-title">Partiels, projet de groupe</h3>
              <p className="small faint" style={{ marginTop: 4 }}>Matchs courts (~35–40 min), exercices principaux seulement. Ils comptent pour la série.</p>
            </div>
            <Switch on={schedule.heavyWeek} label="Semaine chargée" onChange={(v) => apply((x) => A.updateSchedule(x, monday, { heavyWeek: v }))} />
          </div>
        </Card>

        <Card delay={0.15}>
          <CardHead icon="shield" eyebrow="Bouclier" title={`${d.reg.trucesAvailable} disponible${d.reg.trucesAvailable > 1 ? 's' : ''}`} />
          <p className="small faint">
            Une semaine impossible (maladie, partiels) ? Le bouclier annule la perte de PR de la semaine et protège ta série. +1 toutes les {TRUCE_EVERY} semaines complètes, {TRUCE_MAX} maximum.
          </p>
          {(shielded || d.reg.trucesAvailable > 0) && (
            <Button variant={shielded ? 'quiet' : 'outline'} icon="shield" style={{ marginTop: 12 }} onClick={() => {
              apply((x) => A.toggleTruce(x, monday))
              toast(shielded ? 'Bouclier retiré' : 'Bouclier posé : rang protégé cette semaine', 'shield')
            }}>
              {shielded ? 'Retirer le bouclier de cette semaine' : which === 'this' ? 'Protéger cette semaine' : 'Protéger la semaine prochaine'}
            </Button>
          )}
        </Card>

        <Card delay={0.2}>
          <button className="row between" style={{ width: '100%' }} onClick={() => openModal({ id: 'settings' })}>
            <div className="row">
              <span className="card-icon"><Icon name="bell" size={17} /></span>
              <div>
                <div className="eyebrow">Rappels</div>
                <div className="small muted">Heures de match, pesée, handstand, calendrier .ics</div>
              </div>
            </div>
            <Icon name="chevronRight" size={16} />
          </button>
        </Card>
      </div>
    </div>
  )
}
