/**
 * Carrière : rang, courbe d'elo complète, journal des variations,
 * échelle des rangs, calendrier de saison et règles du classement.
 */
import { motion } from 'motion/react'
import { useState } from 'react'
import { addDays, formatDayMonth } from '../core/dates'
import { ELO_RULES, eloHistory } from '../core/elo'
import { allRecords } from '../core/progression'
import { TRUCE_EVERY, TRUCE_MAX } from '../core/streak'
import { RANKS, TIERS, XP_RULES } from '../core/xp'
import { EloChart } from '../charts/EloChart'
import { Heatmap } from '../charts/Heatmap'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { Emblem } from '../ui/Emblem'
import { RankTitle } from './shared'
import { rankColor } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Bar, Card, CardHead, Delta, Segmented, Stat, Tag } from '../ui/kit'

export function Career() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const { elo, rank, reg } = d
  const [range, setRange] = useState<'8w' | '6m' | 'all'>('8w')
  const color = rankColor(elo.tier.rankIndex)
  const history = eloHistory(elo, d.date)
  const from = range === '8w' ? addDays(d.date, -56) : range === '6m' ? addDays(d.date, -182) : history[0]?.date ?? d.date
  const shown = history.filter((h) => h.date >= from)
  const totals = elo.steps.reduce((t, s) => {
    const v = s.after.elo - s.before.elo
    if (v > 0) t.gained += v
    else t.lost -= v
    return t
  }, { gained: 0, lost: 0 })
  const journal = [...elo.steps].reverse().filter((s) => s.after.elo !== s.before.elo || s.kind === 'shield' || s.protectedDrop).slice(0, 40)

  return (
    <div className="screen grid-12">
      {/* En-tête de carrière */}
      <Card tone="raised" hud className="span-12 career-hero" style={{ '--rank': color } as React.CSSProperties}>
        <div className="career-emblem">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 14 }}>
            <Emblem tier={elo.tier} size={168} />
          </motion.div>
        </div>
        <div className="grow">
          <div className="eyebrow">Rang {elo.tier.rankIndex + 1} / {RANKS.length} · palier {elo.tier.index + 1} / {TIERS.length}</div>
          <h2 className="career-rank" style={{ color }}><RankTitle tier={elo.tier} /></h2>
          <p className="small muted">{elo.tier.rank.motto}</p>
          <div className="row between" style={{ marginTop: 18, marginBottom: 6 }}>
            <span><b className="num" style={{ fontSize: 22 }}>{elo.current.pr}</b> <span className="faint">/ 100 PR</span></span>
            <span className="row" style={{ gap: 8 }}>
              {elo.protectionLeft > 0 && <Tag tone="accent" icon="shield">Protection : {elo.protectionLeft} j</Tag>}
              {rank.next ? <span className="small faint">Prochain palier : <b style={{ color: rankColor(rank.next.rankIndex) }}>{rank.next.label}</b></span> : <Tag tone="gold">Sommet du classement</Tag>}
            </span>
          </div>
          <Bar value={elo.current.pr / 100} tone="rank" color={color} label="Points de rang" ticks={20} glow />
          {rank.blockedBy.length > 0 && rank.next && (
            <div className="promo inline">
              <span className="eyebrow gold">Série de promotion · {rank.next.rank.name}</span>
              {rank.blockedBy.map(({ trial, progress }) => (
                <span key={trial.label} className="promo-row">
                  <span className={`promo-dot ${progress >= 1 ? 'on' : ''}`}>{progress >= 1 ? '✓' : '○'}</span>
                  <span className="small">{trial.label}</span>
                  <span className="tiny faint num">{Math.round(progress * 100)} %</span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="career-stats">
          <Stat label="Elo">{elo.current.elo}</Stat>
          <Stat label="Matchs">{data.workouts.length}</Stat>
          <Stat label="Records" tone="gold">{allRecords(data).length}</Stat>
          <Stat label="Meilleure série">{reg.best}<small> sem</small></Stat>
          <Stat label="PR gagnés" tone="win">+{totals.gained}</Stat>
          <Stat label="PR perdus" tone="loss">−{totals.lost}</Stat>
        </div>
      </Card>

      {/* Courbe */}
      <Card className="span-8" delay={0.05}>
        <CardHead
          icon="chart"
          eyebrow="Courbe d’elo"
          title={shown.length > 1 ? <>{shown[0].elo} → {shown.at(-1)!.elo} <Delta value={shown.at(-1)!.elo - shown[0].elo} /></> : 'Elo'}
          action={<Segmented label="Période" value={range} onChange={setRange} options={[{ value: '8w', label: '8 sem.' }, { value: '6m', label: '6 mois' }, { value: 'all', label: 'Tout' }]} />}
        />
        <EloChart history={shown} steps={elo.steps} height={280} />
        <div className="row tiny faint" style={{ gap: 16, marginTop: 8 }}>
          <span className="row" style={{ gap: 6 }}><i className="legend-mark loss" /> Perte</span>
          <span className="row" style={{ gap: 6 }}><i className="legend-mark gold" /> Promotion</span>
          <span className="row" style={{ gap: 6 }}><i className="legend-mark accent" /> Bouclier</span>
        </div>
      </Card>

      {/* Journal */}
      <Card className="span-4 journal-card" delay={0.1}>
        <CardHead icon="grid" eyebrow="Journal" title="Variations d’elo" />
        {journal.length === 0 ? (
          <p className="small faint">Chaque match, quête, perte ou bouclier apparaîtra ici.</p>
        ) : (
          <ol className="journal">
            {journal.map((s) => {
              const v = s.after.elo - s.before.elo
              const promo = s.after.tierIndex > s.before.tierIndex
              const demo = s.after.tierIndex < s.before.tierIndex
              return (
                <li key={s.id} className={promo ? 'promo-line' : demo ? 'demo-line' : ''}>
                  <span className="tiny faint num">{formatDayMonth(s.date)}</span>
                  <span className="grow small">
                    {s.label}
                    {promo && <b className="gold"> · {TIERS[s.after.tierIndex].label}</b>}
                    {demo && <b className="loss"> · {TIERS[s.after.tierIndex].label}</b>}
                    {s.protectedDrop && <span className="accent"> · protégé</span>}
                  </span>
                  {s.kind === 'shield' ? <Tag tone="accent" icon="shield">0</Tag> : <Delta value={v} />}
                </li>
              )
            })}
          </ol>
        )}
      </Card>

      {/* Échelle des rangs */}
      <Card className="span-12" delay={0.15}>
        <CardHead icon="crown" eyebrow="Classement" title="Échelle des rangs" action={<span className="tiny faint">3 divisions par rang (III → II → I) · 100 PR par division</span>} />
        <div className="ladder">
          {RANKS.map((r, ri) => {
            const reached = elo.tier.rankIndex >= ri
            const now = elo.tier.rankIndex === ri
            return (
              <div key={r.id} className={`ladder-rank ${reached ? 'on' : ''} ${now ? 'now' : ''}`} style={{ '--rank': rankColor(ri) } as React.CSSProperties}>
                <Emblem rankIndex={ri} division={r.thresholds.length > 1 ? (now ? elo.tier.division : 'I') : null} size={64} locked={!reached} glow={now} />
                <div className="ladder-name">{r.name}</div>
                <div className="tiny faint num">{r.thresholds[0].toLocaleString('fr-FR')} XP</div>
                {r.trials.length > 0 && (
                  <ul className="ladder-trials">
                    {r.trials.map((t) => <li key={t.label} className={t.check({ bestStreak: reg.best, workouts: data.workouts.length, stage: Math.max(0, ...data.stages.map((s) => s.stage)) }) ? 'ok' : ''}>{t.label}</li>)}
                  </ul>
                )}
                {now && <motion.span layoutId="ladder-you" className="ladder-you">Toi</motion.span>}
              </div>
            )
          })}
        </div>
      </Card>

      {/* Calendrier de saison */}
      <Card className="span-8" delay={0.2}>
        <CardHead icon="calendar" eyebrow="Calendrier de saison" title={`${reg.totalComplete} semaine${reg.totalComplete > 1 ? 's' : ''} complète${reg.totalComplete > 1 ? 's' : ''}`} />
        <Heatmap data={data} today={d.date} />
      </Card>

      {/* Règles */}
      <Card className="span-4" delay={0.25}>
        <CardHead icon="info" eyebrow="Règles du classement" />
        <ul className="rules">
          <li><span className="win num">+{XP_RULES.workout}</span> XP par match gagné ({XP_RULES.workoutBusy} en version courte)</li>
          <li><span className="win num">+{XP_RULES.weekComplete}</span> XP bonus au 3e match de la semaine</li>
          <li><span className="win num">+{XP_RULES.record}</span> XP par record (2 par match)</li>
          <li><span className="win num">+{XP_RULES.handstand} / +{XP_RULES.weighIn} / +{XP_RULES.checkItem}</span> handstand, pesée, case de quête</li>
          <li><span className="gold num">×{d.xp.currentMultiplier.toFixed(2).replace('.', ',')}</span> multiplicateur de série (+5 % par semaine complète, max +50 %)</li>
          <li><span className="loss num">−{ELO_RULES.missedSession}</span> XP par match prévu non joué (rendus si rattrapé)</li>
          <li><span className="loss num">−{ELO_RULES.weekCap}</span> XP maximum de perte par semaine</li>
          <li><Icon name="shield" size={13} /> Bouclier : annule la perte d’une semaine (+1 toutes les {TRUCE_EVERY} semaines, {TRUCE_MAX} max)</li>
          <li><Icon name="shield" size={13} /> {ELO_RULES.protectDays} jours de protection après chaque montée</li>
        </ul>
        <p className="tiny faint" style={{ marginTop: 10 }}>Les PR sont ton XP rapportée à la division : plus tu montes, plus chaque division demande de travail.</p>
      </Card>
    </div>
  )
}
