/**
 * Corps : poids et nutrition. Courbe 55 → 62 kg avec la zone de rythme idéal.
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
import { Icon } from '../ui/Icon'
import { Button, Check, Counter, Dots, Meander, Panel, PanelTitle, QuoteBlock, Segmented, Sheet, Stepper } from '../ui/kit'
import { kg, signed } from '../ui/format'
import { ScreenHeader } from './shared'
import type { Quote } from '../data/quotes'

export function Body() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { openSheet, toast } = useUI()
  const [confirm, setConfirm] = useState<string | null>(null)
  const [historyAll, setHistoryAll] = useState(false)
  const p = data.profile

  const avgs = weeklyAverages(data.weights)
  const deltas = weeklyDeltas(data.weights)
  const current = currentWeight(data.weights, p.startWeightKg)
  const lastDelta = deltas[deltas.length - 1]
  const percent = goalProgress(current, p.startWeightKg, p.goalWeightKg)
  const eta = weeksToGoal(data.weights, p.startWeightKg, p.goalWeightKg)
  const weighs = weighInsThisWeek(data.weights, d.date)
  const kcal = currentKcal(data)
  const advice = calorieAdvice(data, d.date)

  // Zone idéale depuis la première pesée (ou le début du programme).
  const startDate = data.weights[0]?.date ?? p.programStart
  const startKg = avgs[0]?.avg ?? p.startWeightKg
  const zone = idealZone(startDate, startKg, p.goalWeightKg, 40)
  const chartEnd = [addDays(d.date, 14), data.weights.at(-1)?.date ?? d.date].sort().at(-1)!

  // 7 derniers jours de check-list.
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(d.date, i - 6))

  return (
    <>
      <ScreenHeader eyebrow="Poids & nutrition" title="Corps" sub={`${kg(p.startWeightKg)} kg → ${kg(p.goalWeightKg)} kg · ${IDEAL_RATE.min}–${IDEAL_RATE.max} kg par semaine`} />

      <Panel className="hero" delay={0.05}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="eyebrow">Moyenne de la semaine</div>
            <div className="big-number num" style={{ marginTop: 8 }}>
              {data.weights.length ? <Counter value={current} decimals={1} /> : '—'}
              <span style={{ fontSize: 20, fontWeight: 500, color: 'var(--marble-3)', marginLeft: 6 }}>kg</span>
            </div>
            {lastDelta && (
              <span className={`chip ${lastDelta.perWeek >= IDEAL_RATE.min && lastDelta.perWeek <= IDEAL_RATE.max ? 'olive' : lastDelta.perWeek > IDEAL_RATE.max ? 'terra' : ''}`} style={{ marginTop: 10 }}>
                {signed(lastDelta.perWeek, 2)} kg / semaine
              </span>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="eyebrow">Pesées</div>
            <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}><Dots value={Math.min(weighs, 3)} total={WEIGH_INS_PER_WEEK} /></div>
            <div className="tiny muted" style={{ marginTop: 6 }}>{weighs}/{WEIGH_INS_PER_WEEK} cette semaine</div>
          </div>
        </div>
        <div style={{ marginTop: 18 }}>
          <div className="row between small" style={{ marginBottom: 8 }}>
            <span className="muted">Objectif {kg(p.goalWeightKg)} kg</span>
            <span className="num" style={{ fontWeight: 700, color: 'var(--gold-light)' }}><Counter value={percent} suffix=" %" /></span>
          </div>
          <Meander value={percent / 100} label="Progression vers l’objectif de poids" />
          <p className="tiny muted" style={{ marginTop: 8 }}>
            {current >= p.goalWeightKg
              ? 'Objectif atteint. Le temple est reconstruit.'
              : eta === null
                ? 'Pas encore assez de pesées pour estimer la date.'
                : `≈ ${eta} semaine${eta > 1 ? 's' : ''} au rythme actuel (${formatShort(addDays(d.date, eta * 7))}).`}
          </p>
        </div>
        <Button variant="primary" size="lg" block icon="scale" style={{ marginTop: 16 }} onClick={() => openSheet({ id: 'weigh' })}>
          {data.weights.some((w) => w.date === d.date) ? 'Corriger la pesée du jour' : 'Me peser'}
        </Button>
      </Panel>

      <Panel delay={0.1}>
        <PanelTitle eyebrow="Courbe" title="Vers 62 kg" />
        {avgs.length >= 1 ? (
          <LineChart
            series={avgs.map((a) => ({ date: addDays(a.weekStart, 3), value: a.avg }))}
            seriesLabel="Moyenne hebdo"
            dots={data.weights.map((w) => ({ date: w.date, value: w.kg }))}
            band={zone.map((z) => ({ date: addDays(z.date, 3), low: z.low, high: z.high }))}
            bandLabel="Rythme idéal"
            reference={{ value: p.goalWeightKg, label: `Objectif ${kg(p.goalWeightKg)} kg` }}
            unit="kg"
            decimals={1}
            from={startDate}
            to={chartEnd}
          />
        ) : (
          <p className="empty">Pèse-toi 3 fois par semaine, le matin à jeun. La courbe apparaît dès la première pesée.</p>
        )}
      </Panel>

      <Panel delay={0.15}>
        <PanelTitle eyebrow="Nutrition" title="Carburant de reconstruction" />
        <div className="grid-2">
          <div className="stat">
            <div className="stat-label">Calories par jour</div>
            <div className="stat-value num"><Counter value={kcal} /><small>kcal</small></div>
            {data.calories.length > 0 && <div className="stat-foot">Ajusté le {formatShort(data.calories.at(-1)!.date)}</div>}
          </div>
          <div className="stat">
            <div className="stat-label">Protéines</div>
            <div className="stat-value num">{p.proteinTarget}<small>g</small></div>
            <div className="stat-foot">≈ {(p.proteinTarget / current).toFixed(1).replace('.', ',')} g/kg</div>
          </div>
        </div>
        {advice && !data.dismissed[advice.id] && (
          <div className="beat" style={{ marginTop: 12, background: 'rgba(212,175,99,0.08)', boxShadow: 'inset 0 0 0 1px rgba(212,175,99,0.3)' }}>
            <Icon name="flame" style={{ color: 'var(--gold)' }} />
            <div className="grow">
              <div style={{ fontWeight: 650 }}>{advice.title}</div>
              <div className="tiny muted" style={{ marginTop: 2 }}>{advice.message}</div>
            </div>
            <Button variant="outline" onClick={() => {
              apply((x) => A.dismiss(A.changeCalories(x, kcal + advice.delta, advice.title, d.date), advice.id, d.date))
              toast(`Nouvel objectif : ${kcal + advice.delta} kcal`, 'flame')
            }}>OK</Button>
          </div>
        )}
        <div className="divider" />
        <div className="eyebrow" style={{ marginBottom: 8 }}>7 derniers jours</div>
        <div className="week-check">
          {(['protein', 'shake', 'sleep'] as const).map((key) => (
            <div key={key} className="row" style={{ gap: 5 }}>
              <span className="tiny muted" style={{ width: 62, flex: 'none' }}>{{ protein: 'Protéines', shake: 'Shake', sleep: 'Sommeil' }[key]}</span>
              {last7.map((day) => {
                const on = data.checklist[day]?.[key] ?? false
                return day === d.date ? (
                  <Check key={day} on={on} label={`${key} aujourd’hui`} onClick={() => apply((x) => A.toggleCheck(x, day, key))} />
                ) : (
                  <button key={day} className={`mini-check ${on ? 'on' : ''}`} aria-label={`${key} ${day}`} onClick={() => apply((x) => A.toggleCheck(x, day, key))} />
                )
              })}
            </div>
          ))}
        </div>
      </Panel>

      <Panel delay={0.2}>
        <PanelTitle eyebrow="Historique des pesées" />
        {data.weights.length === 0 ? (
          <p className="empty">Aucune pesée.</p>
        ) : (
          <div className="list">
            {[...data.weights].reverse().slice(0, historyAll ? 60 : 6).map((w) => (
              <div key={w.date} className="list-item" style={{ minHeight: 48 }}>
                <div className="grow">
                  <div className="num" style={{ fontWeight: 650 }}>{kg(w.kg)} kg</div>
                  <div className="sub">{formatShort(w.date)}</div>
                </div>
                {confirm === w.date ? (
                  <Button variant="danger" onClick={() => { apply((x) => A.deleteWeight(x, w.date)); setConfirm(null) }}>Supprimer</Button>
                ) : (
                  <button className="icon-btn sm" aria-label="Supprimer cette pesée" onClick={() => setConfirm(w.date)}><Icon name="trash" size={16} /></button>
                )}
              </div>
            ))}
            {data.weights.length > 6 && (
              <Button variant="quiet" onClick={() => setHistoryAll((v) => !v)}>
                {historyAll ? 'Réduire' : `Voir l’historique (${data.weights.length})`}
              </Button>
            )}
          </div>
        )}
      </Panel>
    </>
  )
}

// ---------------------------------------------------------------------------
// Feuille de pesée : 2 gestes (ouvrir, enregistrer)
// ---------------------------------------------------------------------------

export function WeighSheet() {
  const sheet = useUI((s) => s.sheet)
  const { closeSheet, toast } = useUI()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const pickQuote = useStore((s) => s.pickQuote)
  const open = sheet?.id === 'weigh'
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
    closeSheet()
    toast(before && value > before ? `${kg(value)} kg · ${signed(value - before)} kg vs semaine passée` : `${kg(value)} kg enregistrés`, 'scale')
  }

  return (
    <Sheet open={open} onClose={closeSheet} title="Pesée">
      <Stepper label="Poids" value={value} step={0.1} decimals={1} unit="kg" min={30} max={150} onChange={setValue} />
      <Segmented id="when" value={when} onChange={setWhen} options={[{ value: 'today', label: 'Aujourd’hui' }, { value: 'yesterday', label: 'Hier' }]} />
      <p className="tiny muted">Le matin, à jeun, après être passé aux toilettes : toujours dans les mêmes conditions.</p>
      <Button variant="primary" size="lg" block icon="check" onClick={save}>Enregistrer</Button>
      {quote && <div style={{ marginTop: 6, opacity: 0.85 }}><QuoteBlock quote={quote} size="sm" /></div>}
    </Sheet>
  )
}
