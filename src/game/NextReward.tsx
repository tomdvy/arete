/**
 * « Prochaine récompense », toujours visible dans la barre latérale : la vie
 * du boss de la semaine et ce que rapportera le prochain coffre.
 */
import { useMemo } from 'react'
import { weekStart } from '../core/dates'
import { useDerived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { nextMatchCounts } from './counted'
import { inventory } from './inventory'
import { RARITY_RANK } from './items'
import { PITY_AFTER } from './loot'
import { isBloodMoon } from './moon'

export function NextReward() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const setTab = useUI((s) => s.setTab)
  const info = useMemo(() => {
    const inv = inventory(data, d.date)
    const boss = inv.bosses.find((b) => b.weekStart === weekStart(d.date)) ?? null
    let since = 0
    for (const c of inv.chests) since = RARITY_RANK[c.rarity] >= RARITY_RANK.epique ? 0 : since + 1
    const pityIn = Math.max(1, PITY_AFTER + 1 - since)
    const counts = nextMatchCounts(data.workouts, d.date)
    const moon = counts && isBloodMoon(d.date, data.profile)
    return { boss, pityIn, moon, counts }
  }, [data, d.date])
  const { boss, pityIn, moon, counts } = info
  const weekDone = !counts && !data.workouts.some((w) => w.date === d.date)

  return (
    <button className="next-reward" onClick={() => setTab('play')} aria-label="Prochaine récompense">
      <span className="eyebrow">Prochaine récompense</span>
      {boss && !boss.def.sanctuary && boss.status === 'fighting' && (
        <span className="nr-line">
          <span className="nr-label">{boss.def.name}</span>
          <span className="nr-bar"><i style={{ width: `${(boss.hp / boss.maxHp) * 100}%` }} /></span>
          <span className="tiny faint num">{boss.hp} PV · match −{boss.def.final ? 12 : 30}</span>
        </span>
      )}
      {boss?.status === 'down' && <span className="nr-line tiny"><Icon name="check" size={12} /> Boss de la semaine vaincu</span>}
      {boss?.status === 'asleep' && <span className="nr-line tiny faint">Le boss dort : semaine sous bouclier</span>}
      {boss?.def.sanctuary && <span className="nr-line tiny faint">Sanctuaire : {boss.status === 'lit' ? 'éclairé' : `${boss.weakProgress[0]}/2 matchs`}</span>}
      <span className="nr-line nr-chest tiny">
        <Icon name="chest" size={13} />
        <span>{weekDone ? 'Semaine faite : prochain coffre lundi' : !counts ? 'Coffre du jour ouvert · prochain demain' : moon ? 'Lune de sang : 2 coffres au prochain match' : pityIn <= 3 ? `Épique garanti dans ${pityIn} coffre${pityIn > 1 ? 's' : ''}` : 'Un coffre au prochain match'}</span>
      </span>
    </button>
  )
}
