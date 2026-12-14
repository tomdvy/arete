/**
 * Panthéon : rang mythologique, épreuves, série de semaines, heatmap, badges.
 */
import { motion } from 'motion/react'
import * as A from '../core/actions'
import { BADGES, badgeContext, TIER_LABEL } from '../core/badges'
import { formatShort, weekStart } from '../core/dates'
import { TRUCE_EVERY, TRUCE_MAX } from '../core/streak'
import { RANKS, TIERS, XP_RULES } from '../core/xp'
import { Heatmap } from '../charts/Heatmap'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Medal } from '../ui/Medal'
import { Button, Counter, Meander, Panel, PanelTitle, Sheet } from '../ui/kit'
import { ScreenHeader } from './shared'

export function Pantheon() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const { openSheet, toast } = useUI()
  const { rank, reg, xp } = d
  const ctx = badgeContext(data, d.date)
  const unlocked = BADGES.filter((b) => data.badges[b.id])
  const thisWeek = weekStart(d.date)
  const truceThisWeek = data.truces.includes(thisWeek)
  const weekStatus = reg.weeks.find((w) => w.weekStart === thisWeek)?.status

  return (
    <>
      <ScreenHeader eyebrow="Kléos · la gloire" title="Panthéon" sub={`${unlocked.length} / ${BADGES.length} trophées · ${reg.current} semaine${reg.current > 1 ? 's' : ''} d’affilée`} />

      {/* Rang */}
      <Panel className="hero gold" delay={0.05}>
        <div className="rank-hero">
          <motion.div className="rank-emblem" initial={{ rotate: -20, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.2 }}>
            <Medal tier={rank.tier.rankIndex >= 6 ? 'olympien' : rank.tier.rankIndex >= 4 ? 'or' : rank.tier.rankIndex >= 2 ? 'argent' : 'bronze'} shape={rank.tier.rankIndex >= 5 ? 'wreath' : 'laurel'} size={92} />
          </motion.div>
          <div className="grow">
            <div className="eyebrow">Rang {rank.tier.rankIndex + 1} / {RANKS.length}</div>
            <h2 className="engraved" style={{ fontSize: 26, marginTop: 6, lineHeight: 1.1 }}>{rank.tier.rank.name}</h2>
            {rank.tier.division && <div className="engraved" style={{ fontSize: 15, color: 'var(--gold-light)', marginTop: 2 }}>Division {rank.tier.division}</div>}
            <p className="quote sm" style={{ fontSize: 15.5, marginTop: 6, color: 'var(--marble-2)' }}>{rank.tier.rank.motto}</p>
          </div>
        </div>
        <div className="row between" style={{ marginTop: 18, marginBottom: 8 }}>
          <span className="num" style={{ fontWeight: 700, fontSize: 20 }}><Counter value={xp.total} /> XP</span>
          {rank.next && <span className="small muted num">{rank.next.xp.toLocaleString('fr-FR')} XP · {rank.next.label}</span>}
        </div>
        <Meander value={rank.progress} label="Progression vers le palier suivant" />
        <p className="tiny muted" style={{ marginTop: 8 }}>
          {!rank.next ? 'Tu as atteint le sommet de l’Olympe.' : rank.xpReady ? 'Ton XP suffit déjà : il te reste l’épreuve.' : `Encore ${rank.xpToNext.toLocaleString('fr-FR')} XP${d.sessionsToNext ? `, environ ${d.sessionsToNext} séances` : ''}.`}
        </p>

        {rank.blockedBy.length > 0 && (
          <div className="trials">
            <div className="eyebrow" style={{ marginBottom: 8 }}>Épreuves pour devenir {rank.next?.rank.name}</div>
            {rank.blockedBy.map(({ trial, progress }) => (
              <div key={trial.label} style={{ marginBottom: 10 }}>
                <div className="row between small" style={{ marginBottom: 6 }}>
                  <span>{trial.label}</span>
                  <span className="num muted">{Math.round(progress * 100)} %</span>
                </div>
                <Meander value={progress} thin label={trial.label} />
              </div>
            ))}
          </div>
        )}

        <div className="row" style={{ marginTop: 14, gap: 8 }}>
          <span className="chip gold"><Icon name="flame" size={13} /> Ferveur ×{xp.currentMultiplier.toFixed(2).replace('.', ',')}</span>
          <button className="chip" onClick={() => openSheet({ id: 'ranks' })}>Tous les rangs <Icon name="chevronRight" size={12} /></button>
        </div>
      </Panel>

      {/* Régularité */}
      <Panel delay={0.1}>
        <PanelTitle eyebrow="Régularité" title="Semaines complètes" />
        <div className="grid-3">
          <div className="stat" style={{ padding: 12 }}>
            <div className="stat-label">Série</div>
            <div className="stat-value num"><Counter value={reg.current} /></div>
          </div>
          <div className="stat" style={{ padding: 12 }}>
            <div className="stat-label">Record</div>
            <div className="stat-value num">{reg.best}</div>
          </div>
          <div className="stat" style={{ padding: 12 }}>
            <div className="stat-label">Total</div>
            <div className="stat-value num">{reg.totalComplete}</div>
          </div>
        </div>
        <div className="divider" />
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Icon name="shield" size={26} style={{ color: 'var(--aegean-light)', flex: 'none' }} />
          <div className="grow">
            <div style={{ fontWeight: 650 }}>Trêve olympique · {reg.trucesAvailable} disponible{reg.trucesAvailable > 1 ? 's' : ''}</div>
            <p className="tiny muted" style={{ marginTop: 3 }}>
              Pendant les Jeux, les cités grecques suspendaient leurs guerres. Une trêve protège ta série pendant une semaine impossible (maladie, partiels). +1 toutes les {TRUCE_EVERY} semaines complètes, {TRUCE_MAX} maximum.
            </p>
            {weekStatus !== 'complete' && (truceThisWeek || reg.trucesAvailable > 0) && (
              <Button variant="outline" style={{ marginTop: 10 }} onClick={() => {
                apply((x) => A.toggleTruce(x, thisWeek))
                toast(truceThisWeek ? 'Trêve retirée' : 'Trêve posée : ta série est protégée', 'shield')
              }}>
                {truceThisWeek ? 'Retirer la trêve de cette semaine' : 'Poser une trêve cette semaine'}
              </Button>
            )}
          </div>
        </div>
      </Panel>

      {/* Heatmap */}
      <Panel delay={0.15}>
        <PanelTitle eyebrow="L’année gravée" />
        <Heatmap data={data} today={d.date} />
      </Panel>

      {/* Trophées */}
      <Panel delay={0.2}>
        <PanelTitle eyebrow="Salle des trophées" title={`${unlocked.length} sur ${BADGES.length}`} />
        <div className="badges">
          {BADGES.map((b, i) => {
            const on = !!data.badges[b.id]
            return (
              <motion.button
                key={b.id}
                className={`badge ${on ? 'on' : ''}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.25 + i * 0.02 }}
                onClick={() => openSheet({ id: 'badge', badgeId: b.id })}
                aria-label={`${b.name}${on ? '' : ', verrouillé'}`}
              >
                <Medal tier={b.tier} shape={b.shape} locked={!on} progress={b.progress(ctx)} size={64} />
                <span className="badge-name">{b.name}</span>
              </motion.button>
            )
          })}
        </div>
      </Panel>
    </>
  )
}

// ---------------------------------------------------------------------------
// Feuilles : détail d'un badge, liste des rangs
// ---------------------------------------------------------------------------

export function BadgeSheet() {
  const sheet = useUI((s) => s.sheet)
  const closeSheet = useUI((s) => s.closeSheet)
  const data = useStore((s) => s.data)
  const d = useDerived()
  const b = sheet?.id === 'badge' ? BADGES.find((x) => x.id === sheet.badgeId) : null
  const on = b ? data.badges[b.id] : undefined
  const progress = b ? b.progress(badgeContext(data, d.date)) : 0
  return (
    <Sheet open={!!b} onClose={closeSheet} title={b?.name ?? ''}>
      {b && (
        <div style={{ textAlign: 'center' }}>
          <motion.div initial={{ rotateY: 180, scale: 0.6 }} animate={{ rotateY: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 12 }} style={{ display: 'inline-block' }}>
            <Medal tier={b.tier} shape={b.shape} locked={!on} progress={progress} size={150} />
          </motion.div>
          <div className="eyebrow" style={{ marginTop: 10 }}>{TIER_LABEL[b.tier]}</div>
          <p style={{ marginTop: 10, fontSize: 16 }}>{b.description}</p>
          <p className="small muted" style={{ marginTop: 8 }}>
            {on ? `Débloqué le ${formatShort(on)}` : `Progression : ${Math.round(progress * 100)} %`}
          </p>
        </div>
      )}
    </Sheet>
  )
}

export function RanksSheet() {
  const sheet = useUI((s) => s.sheet)
  const closeSheet = useUI((s) => s.closeSheet)
  const d = useDerived()
  return (
    <Sheet open={sheet?.id === 'ranks'} onClose={closeSheet} title="Les rangs">
      <p className="small muted">
        XP : séance {XP_RULES.workout}, semaine complète +{XP_RULES.weekComplete}, record +{XP_RULES.record}, handstand {XP_RULES.handstand}, pesée {XP_RULES.weighIn}, case de check-list {XP_RULES.checkItem}.
        La Ferveur ajoute +5 % par semaine complète d’affilée (jusqu’à +50 %). Tu ne perds jamais d’XP.
      </p>
      {RANKS.map((r, ri) => {
        const reached = d.rank.tier.rankIndex >= ri
        return (
          <div key={r.id} className={`rank-row ${reached ? 'on' : ''} ${d.rank.tier.rankIndex === ri ? 'now' : ''}`}>
            <div className="row between">
              <div className="engraved" style={{ fontSize: 16 }}>{r.name}</div>
              <span className="tiny muted num">dès {r.thresholds[0].toLocaleString('fr-FR')} XP</span>
            </div>
            <p className="tiny muted" style={{ marginTop: 3, fontStyle: 'italic' }}>{r.motto}</p>
            {r.trials.length > 0 && (
              <ul className="tiny" style={{ margin: '6px 0 0', paddingLeft: 16, color: 'var(--marble-2)' }}>
                {r.trials.map((t) => <li key={t.label}>{t.check(d.stats) ? '✓ ' : ''}{t.label}</li>)}
              </ul>
            )}
            {r.thresholds.length > 1 && (
              <div className="row tiny num muted" style={{ gap: 10, marginTop: 6 }}>
                {TIERS.filter((t) => t.rankIndex === ri).map((t) => <span key={t.index}>{t.division} · {t.xp.toLocaleString('fr-FR')}</span>)}
              </div>
            )}
          </div>
        )
      })}
    </Sheet>
  )
}
