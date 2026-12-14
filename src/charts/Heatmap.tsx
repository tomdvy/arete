/**
 * Calendrier de l'année façon heatmap (colonnes = semaines, lignes = jours).
 * Échelle séquentielle à une seule teinte (cyan) : rien → action → handstand →
 * séance → séance avec record. Le jour courant est entouré.
 */
import { useEffect, useMemo, useRef } from 'react'
import { addDays, formatShort, fromISO, weekStart } from '../core/dates'
import { heatmap } from '../core/streak'
import type { AppData, ISODate } from '../core/types'

const MONTHS = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc']
const LEVEL_LABEL = ['Rien', 'Pesée ou check-list', 'Handstand', 'Séance', 'Séance + record']

export function Heatmap({ data, today }: { data: AppData; today: ISODate }) {
  const scroller = useRef<HTMLDivElement>(null)
  // 53 semaines glissantes, la semaine courante à droite.
  const start = addDays(weekStart(today), -52 * 7)
  const end = addDays(weekStart(today), 6)
  const days = useMemo(() => heatmap(data, start, end), [data, start, end])

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [])

  const months = Array.from({ length: 53 }, (_, w) => {
    const monday = addDays(start, w * 7)
    const d = fromISO(monday)
    return d.getDate() <= 7 ? MONTHS[d.getMonth()] : ''
  })

  return (
    <div>
      <div className="heatmap-scroll" ref={scroller}>
        <div className="heat-months" style={{ gridTemplateColumns: 'repeat(53, 12px)' }}>
          {months.map((m, i) => <span key={i}>{m}</span>)}
        </div>
        <div className="heatmap" role="grid" aria-label="Calendrier de la saison">
          {days.map((d) => (
            <div
              key={d.date}
              role="gridcell"
              className={`heat ${d.date > today ? 'future' : d.level ? `l${d.level}` : ''} ${d.date === today ? 'today' : ''}`}
              title={`${formatShort(d.date)} : ${LEVEL_LABEL[d.level]}`}
              aria-label={`${formatShort(d.date)} : ${LEVEL_LABEL[d.level]}`}
            />
          ))}
        </div>
      </div>
      <div className="row tiny faint" style={{ marginTop: 10, gap: 6, justifyContent: 'flex-end' }}>
        Moins
        {[0, 1, 2, 3, 4].map((l) => <span key={l} className={`heat ${l ? `l${l}` : ''}`} style={{ display: 'inline-block' }} />)}
        Plus
      </div>
    </div>
  )
}
