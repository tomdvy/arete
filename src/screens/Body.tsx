/**
 * Corps : la quête principale (55 → 62 kg).
 * Barre de quête avec jalons, courbe et zone de rythme idéal, nutrition,
 * check-list protéines / shake / sommeil, historique des pesées.
 */
import { useEffect, useState } from 'react'
import * as A from '../core/actions'
import { addDays, formatShort, today, weekStart } from '../core/dates'
import {
  calorieAdvice, currentKcal, currentWeight, goalProgress, idealZone, IDEAL_RATE, weeklyAverages, weeklyDeltas, weeksToGoal, weighInsThisWeek, WEIGH_INS_PER_WEEK,
} from '../core/weight'
import { LineChart } from '../charts/LineChart'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { milestones } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Bar, Button, Card, CardHead, Check, Counter, Empty, Modal, Pips, QuoteBlock, Segmented, Stat, Stepper, Tag } from '../ui/kit'
import { kg, signed } from '../ui/format'
import type { Quote } from '../data/quotes'

export function Body() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { openModal, toast } = useUI()
  const [confirm, setConfirm] = useState<string | null>(null)
  const [historyAll, setHistoryAll] = useState(false)
  const p = data.profile

  const avgs = weeklyAverages(data.weights)
  const deltas = weeklyDeltas(data.weights)
  const current = currentWeight(data.weights, p.startWeightKg)
  const lastDelta = deltas.at(-1)
  const percent = goalProgress(current, p.startWeightKg, p.goalWeightKg)
  const eta = weeksToGoal(data.weights, p.startWeightKg, p.goalWeightKg)
  const weighs = weighInsThisWeek(data.weights, d.date)
  const kcal = currentKcal(data)
  const advice = calorieAdvice(data, d.date)
  const span = p.goalWeightKg - p.startWeightKg
  const marks = milestones(p.startWeightKg, p.goalWeightKg)

  // Zone idéale depuis la première pesée (ou le début du programme).
  const startDate = data.weights[0]?.date ?? p.programStart
  const startKg = avgs[0]?.avg ?? p.startWeightKg
  const zone = idealZone(startDate, startKg, p.goalWeightKg, 40)
  const chartEnd = [addDays(d.date, 14), data.weights.at(-1)?.date ?? d.date].sort().at(-1)!
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(d.date, i - 6))

  const rate = lastDelta?.perWeek
  const rateTone = rate === undefined ? undefined : rate >= IDEAL_RATE.min && rate <= IDEAL_RATE.max ? 'win' : rate > IDEAL_RATE.max ? 'warn' : undefined
  const rateLabel = rate === undefined ? null : rate >= IDEAL_RATE.min && rate <= IDEAL_RATE.max ? 'Dans la zone' : rate > IDEAL_RATE.max ? 'Au-dessus de la zone' : 'Sous la zone'

  return (
    <div className="screen grid-12">
      {/* Quête principale */}
      <Card tone="raised" hud className="span-12 quest-main">
        <div className="row top" style={{ gap: 28 }}>
          <div>
            <div className="eyebrow gold">Quête principale</div>
            <h2 className="quest-title">Reprendre {kg(span)} kg de muscle</h2>
            <div className="quest-weight">
              <span className="num">{data.weights.length ? <Counter value={current} decimals={1} /> : '—'}</span>
              <small>kg · moyenne de la semaine</small>
            </div>
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              {rate !== undefined && <Tag tone={rateTone}>{signed(rate, 2)} kg / sem · {rateLabel}</Tag>}
              <Tag>Zone idéale {kg(IDEAL_RATE.min)}–{kg(IDEAL_RATE.max)} kg / sem</Tag>
            </div>
          </div>
          <div className="grow quest-track">
            <div className="row between small" style={{ marginBottom: 10 }}>
              <span className="faint num">{kg(p.startWeightKg)} kg</span>
              <span className="num gold" style={{ fontWeight: 600 }}><Counter value={percent} suffix=" %" /></span>
              <span className="faint num">{kg(p.goalWeightKg)} kg</span>
            </div>
            <Bar
              value={percent / 100}
              tone="gold"
              label="Progression de la quête principale"
              ticks={Math.max(1, Math.round(span * 2))}
              marks={marks.map((m) => ({ at: (m - p.startWeightKg) / span, label: `${m} kg`, on: current >= m }))}
              glow
            />
            <p className="small faint" style={{ marginTop: 46 }}>
              {current >= p.goalWeightKg
                ? 'Quête accomplie. Garde le rythme pour la consolider.'
                : eta === null
                  ? 'Pèse-toi 3 fois cette semaine pour estimer l’arrivée.'
                  : `≈ ${eta} semaine${eta > 1 ? 's' : ''} au rythme actuel (vers le ${formatShort(addDays(d.date, eta * 7))}).`}
            </p>
          </div>
          <div className="col" style={{ alignItems: 'flex-end', gap: 12 }}>
            <div className="col" style={{ alignItems: 'flex-end', gap: 4 }}>
              <span className="eyebrow">Pesées</span>
              <Pips value={Math.min(weighs, 3)} total={WEIGH_INS_PER_WEEK} />
              <span className="tiny faint">{weighs}/{WEIGH_INS_PER_WEEK} cette semaine</span>
            </div>
            <Button variant="primary" size="lg" icon="scale" kbd="P" onClick={() => openModal({ id: 'weigh' })}>
              {data.weights.some((w) => w.date === d.date) ? 'Corriger' : 'Me peser'}
            </Button>
          </div>
        </div>
      </Card>

      <div className="span-8 col-stack">
        <Card delay={0.05}>
          <CardHead icon="chart" eyebrow="Courbe" title={`Vers ${kg(p.goalWeightKg)} kg`} />
          {avgs.length >= 1 ? (
            <LineChart
              series={avgs.map((a) => ({ date: addDays(a.weekStart, 3), value: a.avg }))}
              seriesLabel="Moyenne hebdo"
              dots={data.weights.map((w) => ({ date: w.date, value: w.kg }))}
              band={zone.map((z) => ({ date: addDays(z.date, 3), low: z.low, high: z.high }))}
              bandLabel="Rythme idéal (0,3–0,5 kg / sem)"
              reference={{ value: p.goalWeightKg, label: `Objectif ${kg(p.goalWeightKg)} kg` }}
              unit="kg"
              decimals={1}
              from={startDate}
              to={chartEnd}
              height={260}
            />
          ) : (
            <Empty icon="scale">Pèse-toi 3 fois par semaine, le matin à jeun. La courbe apparaît dès la première pesée.</Empty>
          )}
        </Card>

        <Card delay={0.1}>
          <CardHead icon="target" eyebrow="Hygiène" title="7 derniers jours" />
          <div className="week-check">
            <span />
            {last7.map((day) => <span key={day} className={`wc-day ${day === d.date ? 'today' : ''}`}>{formatShort(day).split(' ')[0]}</span>)}
            {(['protein', 'shake', 'sleep'] as const).map((key) => [
              <span key={`${key}-l`} className="wc-label">{{ protein: `Protéines ${p.proteinTarget} g`, shake: 'Shake maison', sleep: '7 h de sommeil' }[key]}</span>,
              ...last7.map((day) => {
                const on = data.checklist[day]?.[key] ?? false
                return (
                  <span key={`${key}-${day}`} className="wc-cell">
                    <Check on={on} label={`${key} ${day}`} onClick={() => apply((x) => A.toggleCheck(x, day, key))} />
                  </span>
                )
              }),
            ])}
          </div>
        </Card>
      </div>

      <div className="span-4 col-stack">
        <Card delay={0.05}>
          <CardHead icon="flame" eyebrow="Nutrition" title="Carburant" />
          <div className="grid-2 tight">
            <Stat label="Calories / jour" foot={data.calories.length > 0 ? `ajusté le ${formatShort(data.calories.at(-1)!.date)}` : 'objectif de départ'}><Counter value={kcal} /><small> kcal</small></Stat>
            <Stat label="Protéines" foot={`≈ ${(p.proteinTarget / current).toFixed(1).replace('.', ',')} g/kg`}>{p.proteinTarget}<small> g</small></Stat>
          </div>
          {advice && !data.dismissed[advice.id] && (
            <div className="advice">
              <Icon name="flame" size={18} />
              <div className="grow">
                <div style={{ fontWeight: 600 }}>{advice.title}</div>
                <div className="tiny faint">{advice.message}</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => {
                apply((x) => A.dismiss(A.changeCalories(x, kcal + advice.delta, advice.title, d.date), advice.id, d.date))
                toast(`Nouvel objectif : ${kcal + advice.delta} kcal`, 'flame')
              }}>Appliquer</Button>
            </div>
          )}
          <p className="tiny faint" style={{ marginTop: 12 }}>Règle simple : si la moyenne ne monte pas de 0,3 kg en 2 semaines, +200 kcal. Au-dessus de 0,5 kg/sem, −100 kcal.</p>
        </Card>

        <Card delay={0.1}>
          <CardHead icon="scale" eyebrow="Historique des pesées" />
          {data.weights.length === 0 ? (
            <Empty icon="scale">Aucune pesée pour l’instant.</Empty>
          ) : (
            <table className="table compact">
              <tbody>
                {[...data.weights].reverse().slice(0, historyAll ? 80 : 7).map((w) => (
                  <tr key={w.date}>
                    <td>{formatShort(w.date)}</td>
                    <td className="num r">{kg(w.kg)} kg</td>
                    <td className="r" style={{ width: 90 }}>
                      {confirm === w.date ? (
                        <Button size="sm" variant="danger" onClick={() => { apply((x) => A.deleteWeight(x, w.date)); setConfirm(null) }}>Supprimer</Button>
                      ) : (
                        <button className="icon-btn sm ghosty" aria-label={`Supprimer la pesée du ${formatShort(w.date)}`} onClick={() => setConfirm(w.date)}><Icon name="trash" size={14} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {data.weights.length > 7 && <Button size="sm" variant="quiet" onClick={() => setHistoryAll((v) => !v)}>{historyAll ? 'Réduire' : `Tout voir (${data.weights.length})`}</Button>}
        </Card>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Fenêtre de pesée : 2 gestes (ouvrir, Entrée)
// ---------------------------------------------------------------------------

export function WeighModal() {
  const modal = useUI((s) => s.modal)
  const { closeModal, toast } = useUI()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const pickQuote = useStore((s) => s.pickQuote)
  const open = modal?.id === 'weigh'
  const lastKg = data.weights.at(-1)?.kg ?? data.profile.startWeightKg
  const [value, setValue] = useState(lastKg)
  const [when, setWhen] = useState<'today' | 'yesterday'>('today')
  const [quote, setQuote] = useState<Quote | null>(null)

  useEffect(() => {
    if (!open) return
    const t = today()
    setValue(data.weights.find((w) => w.date === t)?.kg ?? lastKg)
    setWhen('today')
    setQuote(pickQuote('input'))
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    const date = when === 'today' ? today() : addDays(today(), -1)
    const before = weeklyAverages(data.weights).filter((a) => a.weekStart < weekStart(date)).at(-1)?.avg
    apply((x) => A.addWeight(x, value, date))
    closeModal()
    toast(before ? `${kg(value)} kg · ${signed(value - before)} kg vs semaine passée` : `${kg(value)} kg enregistrés`, 'scale')
  }

  return (
    <Modal open={open} onClose={closeModal} eyebrow="Saisie rapide" title="Pesée" size="sm">
      <form className="col" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); save() }}>
        <Stepper label="Poids" value={value} step={0.1} decimals={1} unit="kg" min={30} max={150} onChange={setValue} />
        <Segmented label="Jour de la pesée" value={when} onChange={setWhen} options={[{ value: 'today', label: 'Aujourd’hui' }, { value: 'yesterday', label: 'Hier' }]} />
        <p className="tiny faint">Le matin, à jeun, après être passé aux toilettes : toujours dans les mêmes conditions. Flèches ↑ ↓ dans le champ pour ajuster.</p>
        <Button type="submit" variant="primary" size="lg" block icon="check" kbd="↩">Enregistrer</Button>
        {quote && <div style={{ opacity: 0.85 }}><QuoteBlock quote={quote} size="sm" /></div>}
      </form>
    </Modal>
  )
}
