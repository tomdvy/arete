/**
 * Carte du boss de la semaine (accueil) : sa vie, son point faible, et ce
 * qui lui fait mal. Sous bouclier il dort ; en décharge, c'est un sanctuaire.
 */
import { useMemo } from 'react'
import { weekStart } from '../core/dates'
import { useDerived } from '../hooks/useDerived'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Card } from '../ui/kit'
import { Avatar } from './Avatar'
import { bossLook, HIT } from './bosses'
import { inventory } from './inventory'
import { ITEM } from './items'
import { useGame } from './useGame'

export function BossCard({ delay = 0 }: { delay?: number }) {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const setTab = useUI((s) => s.setTab)
  const reduced = useReducedMotion()
  const { look } = useGame()
  const boss = useMemo(() => inventory(data, d.date).bosses.find((b) => b.weekStart === weekStart(d.date)) ?? null, [data, d.date])
  if (!boss) return null
  const { def } = boss
  const sanctuary = !!def.sanctuary
  const pct = (boss.hp / boss.maxHp) * 100
  const perMatch = def.final ? HIT.finalMatch : HIT.match

  return (
    <Card delay={delay} className={`boss-card st-${boss.status}`} onClick={() => setTab('play')} role="button" tabIndex={0} aria-label={`Boss de la semaine : ${def.name}`}>
      <div className="boss-card-art" aria-hidden="true">
        {sanctuary ? (
          <svg viewBox="0 0 120 140" className="sanctuary-art">
            <path d="M14 136 V64 Q14 18 60 8 Q106 18 106 64 V136 Z" fill="#0b0a0b" stroke="#f3eee6" strokeWidth="2" />
            <path d="M30 136 V70 Q30 34 60 26 Q90 34 90 70 V136 Z" fill={boss.status === 'lit' ? '#e0233f' : '#2a0a10'} opacity={boss.status === 'lit' ? 0.7 : 0.6} />
            <path d="M60 30 V136 M30 84 H90" stroke="#0b0a0b" strokeWidth="4" />
          </svg>
        ) : (
          <Avatar look={bossLook(look, boss)} pose={boss.status === 'down' ? 'tired' : 'guard'} shade={def.shade} reduced={reduced || boss.status !== 'fighting'} />
        )}
        {boss.status === 'down' && <span className="boss-card-stamp">Vaincu</span>}
        {boss.status === 'asleep' && <span className="boss-card-zz">Zzz</span>}
      </div>
      <div className="boss-card-body">
        <div className="row between">
          <span className="eyebrow accent">{sanctuary ? 'Étage 8 · décharge' : `Boss de la semaine · étage ${def.week}`}</span>
          <span className="card-link inline">La Tour <Icon name="chevronRight" size={13} /></span>
        </div>
        <h3 className="boss-card-name">{def.name}</h3>
        {boss.status === 'asleep' ? (
          <p className="small muted">Il dort : ta semaine est sous bouclier. Aucun combat, aucune perte.</p>
        ) : sanctuary ? (
          <>
            <p className="small muted">{def.taunt}</p>
            <div className="boss-card-weak"><Icon name="flame" size={14} /> {boss.status === 'lit' ? 'Sanctuaire éclairé.' : `${def.weakLabel} (${boss.weakProgress[0]}/2)`}</div>
          </>
        ) : boss.status === 'down' ? (
          <p className="small">Vaincu{def.title && ITEM[def.title] ? <> · titre gagné : <b className="gold">{ITEM[def.title].name}</b></> : null}. Il ne reviendra qu’à la saison prochaine.</p>
        ) : (
          <>
            <div className="boss-card-hp">
              <div className="boss-hp-track small"><span className="boss-hp-fill" style={{ width: `${pct}%` }} /></div>
              <span className="num">{boss.hp}<small>/{boss.maxHp}</small></span>
            </div>
            <div className={`boss-card-weak ${boss.weakDone ? 'done' : ''}`}>
              <Icon name={boss.weakDone ? 'check' : 'target'} size={14} />
              <span>{def.final ? def.weakLabel : `Point faible : ${def.weakLabel.charAt(0).toLowerCase()}${def.weakLabel.slice(1)}`}{!def.final && boss.weakProgress[1] > 1 && !boss.weakDone ? ` (${boss.weakProgress[0]}/${boss.weakProgress[1]})` : ''}</span>
            </div>
            <p className="tiny faint">Match −{perMatch} · bonne journée −{HIT.day}{def.final ? '' : ` · point faible −${HIT.weak}`}.</p>
          </>
        )}
      </div>
    </Card>
  )
}
