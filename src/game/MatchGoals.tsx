/**
 * Objectifs du match, en direct (panneau du match) et au bilan (écran de
 * victoire). Trois étoiles : la 3e garantit un coffre rare au moins.
 */
import { motion } from 'motion/react'
import { useMemo } from 'react'
import type { ActiveWorkout, ISODate, WorkoutLog } from '../core/types'
import { useStore } from '../store/useStore'
import { Icon } from '../ui/Icon'
import { nextMatchCounts } from './counted'
import { isBloodMoon } from './moon'
import { activeAsMatch, challengeDone, challengeOf, evaluateObjectives, objectivesOf, type Objective } from './objectives'

function Row({ o }: { o: Objective }) {
  return (
    <li className={`goal ${o.done ? 'done' : ''}`}>
      <span className="goal-star" aria-hidden="true"><Icon name="star" size={14} /></span>
      <span className="grow goal-label">{o.label}</span>
      <span className="num goal-n">{o.progress[0]}/{o.progress[1]}</span>
    </li>
  )
}

/** Panneau du match en cours. */
export function LiveGoals({ a, date }: { a: ActiveWorkout; date: ISODate }) {
  const data = useStore((s) => s.data)
  const m = useMemo(() => activeAsMatch(a, date), [a, date])
  const goals = useMemo(() => evaluateObjectives(data, m), [data, m])
  const firstToday = !data.workouts.some((w) => w.date === date)
  const counts = nextMatchCounts(data.workouts, date)
  const challenge = useMemo(() => (counts ? challengeOf(data, date) : null), [data, date, counts])
  const won = challenge ? challengeDone(data, challenge, m) : false
  const moon = counts && isBloodMoon(date, data.profile)
  const stars = goals.filter((g) => g.done).length
  return (
    <section className="live-goals" aria-label="Objectifs du match">
      <div className="row between">
        <span className="eyebrow">Objectifs</span>
        <span className="goal-stars" aria-label={`${stars} sur 3`}>
          {goals.map((g) => <Icon key={g.id} name="star" size={13} className={g.done ? 'on' : ''} />)}
        </span>
      </div>
      <ul className="goals">{goals.map((g) => <Row key={g.id} o={g} />)}</ul>
      <p className="tiny faint">
        {!counts
          ? firstToday ? 'Semaine déjà complète : ce match est en plus, sans coffre ni coup au boss. Le repos aussi fait monter.' : 'Deuxième match du jour : sans coffre ni coup au boss.'
          : stars === 3 ? 'Trois étoiles : coffre rare au minimum.' : '3 étoiles = coffre rare au minimum.'}
      </p>
      {challenge && (
        <div className={`challenge ${won ? 'done' : ''}`}>
          <span className="eyebrow">Défi surprise{won ? ' · réussi' : ''}</span>
          <span className="small">{challenge.label}</span>
          <span className="tiny faint">Réussi : coffre épique au minimum.</span>
        </div>
      )}
      {moon && (
        <div className="moon-tag">
          <Icon name="moon" size={14} /> <span className="small">Lune de sang : deux coffres ce soir.</span>
        </div>
      )}
    </section>
  )
}

/** Étoiles du bilan de match. */
export function GoalsSummary({ w, reduced, delay = 0 }: { w: WorkoutLog; reduced: boolean; delay?: number }) {
  const data = useStore((s) => s.data)
  const goals = useMemo(() => objectivesOf(data, w), [data, w])
  return (
    <div className="me-goals">
      <div className="row between">
        <span className="eyebrow">Objectifs</span>
        <span className="goal-stars big">
          {goals.map((g, i) => (
            <motion.span key={g.id} initial={reduced ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: reduced ? 0 : delay + i * 0.18, type: 'spring', stiffness: 400, damping: 14 }}>
              <Icon name="star" size={22} className={g.done ? 'on' : ''} />
            </motion.span>
          ))}
        </span>
      </div>
      <ul className="goals">{goals.map((g) => <Row key={g.id} o={g} />)}</ul>
    </div>
  )
}
