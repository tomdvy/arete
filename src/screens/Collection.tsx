/**
 * Collection : la garde-robe (essayer, équiper), les titres, les fonds et
 * les gestes, le bestiaire des boss et les pages perdues. Ce qui n'est pas
 * encore trouvé reste une silhouette.
 */
import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { formatDayMonth } from '../core/dates'
import { Avatar } from '../game/Avatar'
import { Backdrop } from '../game/Backdrop'
import { BOSSES, bossLook } from '../game/bosses'
import { equip, setBackground, setTitle } from '../game/actions'
import { inventory } from '../game/inventory'
import { ItemArt } from '../game/ItemArt'
import { GEAR_SLOTS, ITEMS, KIND_LABEL, RARITIES, SLOT_LABEL, type GearSlot, type Item, type ItemKind } from '../game/items'
import { RARITY_HEX } from '../game/palette'
import type { PoseName } from '../game/rig'
import { useGame } from '../game/useGame'
import { ChapterPage } from '../game/StoryPanels'
import { CHAPTERS, chaptersUnlocked } from '../game/story'
import { RANKS } from '../core/xp'
import { useDerived } from '../hooks/useDerived'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { sound } from '../lib/feedback'
import { useStore } from '../store/useStore'
import { RARITY_LABEL } from '../ui/game'
import { Icon } from '../ui/Icon'
import { Card, CardHead, Segmented } from '../ui/kit'
import { useUI } from '../store/ui'


const style = (i: Item) => ({ '--rar': RARITY_HEX[i.rarity] }) as React.CSSProperties

function Tile({ item, owned, on, onClick, onHover, look, small }: { item: Item; owned: boolean; on?: boolean; onClick?: () => void; onHover?: (h: boolean) => void; look: ReturnType<typeof useGame>['look']; small?: boolean }) {
  return (
    <button
      className={`tile ${owned ? '' : 'is-locked'} ${on ? 'is-on' : ''} ${small ? 'small' : ''}`}
      style={style(item)}
      onClick={owned ? onClick : undefined}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      aria-disabled={!owned}
      title={owned ? `${item.name} — ${item.text}` : `${RARITY_LABEL[item.rarity]} · ${item.source === 'boss' ? 'gagné sur un boss' : 'dans les coffres'}`}
    >
      <ItemArt item={item} look={look} locked={!owned} reduced />
      <span className="tile-name">{owned ? item.name : '???'}</span>
      {on && <span className="tile-on"><Icon name="check" size={12} weight={2.6} /></span>}
    </button>
  )
}

function Wardrobe() {
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const reduced = useReducedMotion()
  const { look, owned, gear, title, background } = useGame()
  const [preview, setPreview] = useState<{ slot?: GearSlot; id?: string; bg?: string; pose?: PoseName } | null>(null)
  const [pose, setPose] = useState<PoseName | null>(null)

  const shownGear = { ...gear, ...(preview?.slot ? { [preview.slot]: preview.id } : {}) }
  const shownBg = preview?.bg ?? background
  const byKind = (k: ItemKind) => ITEMS.filter((i) => i.kind === k)
  const play = (p: PoseName) => {
    setPose(p)
    sound.flip()
    setTimeout(() => setPose(null), 1600)
  }

  return (
    <div className="wardrobe">
      <div className="mannequin">
        <Backdrop id={shownBg} />
        <Avatar look={look} gear={shownGear} pose={pose ?? preview?.pose ?? 'stand'} reduced={reduced} />
        <div className="mannequin-foot">
          <div className={`hero-title ${title ? `r-${title.rarity}` : ''}`}>{title ? title.name : 'Sans titre'}</div>
          <div className="tiny faint">Survole un objet pour l’essayer, clique pour le porter.</div>
        </div>
      </div>

      <div className="wardrobe-lists">
        {GEAR_SLOTS.map((slot) => {
          const items = ITEMS.filter((i) => i.kind === 'gear' && i.slot === slot)
          return (
            <section key={slot} className="slot-row">
              <div className="row between">
                <span className="eyebrow">{SLOT_LABEL[slot]}</span>
                {gear[slot] && <button className="card-link inline" onClick={() => apply((d) => equip(d, slot, null))}>Retirer</button>}
              </div>
              <div className="tiles">
                {items.map((i) => (
                  <Tile
                    key={i.id}
                    item={i}
                    look={look}
                    owned={owned.has(i.id)}
                    on={gear[slot] === i.id}
                    onHover={(h) => setPreview(h && owned.has(i.id) ? { slot, id: i.id } : null)}
                    onClick={() => { apply((d) => equip(d, slot, gear[slot] === i.id ? null : i.id)); sound.tick() }}
                  />
                ))}
              </div>
            </section>
          )
        })}

        <section className="slot-row">
          <span className="eyebrow">Titres</span>
          <div className="title-list">
            {byKind('title').map((i) => {
              const has = owned.has(i.id)
              const on = data.game.title === i.id
              return (
                <button key={i.id} className={`title-chip ${has ? '' : 'is-locked'} ${on ? 'is-on' : ''}`} style={style(i)} disabled={!has} onClick={() => { apply((d) => setTitle(d, on ? null : i.id)); sound.tick() }} title={has ? i.text : i.source === 'boss' ? 'Gagné sur un boss' : 'Dans les coffres'}>
                  {has ? i.name : '???'}
                </button>
              )
            })}
          </div>
        </section>

        <section className="slot-row">
          <span className="eyebrow">Fonds de l’accueil</span>
          <div className="tiles">
            {byKind('background').map((i) => (
              <Tile key={i.id} item={i} look={look} owned={owned.has(i.id)} on={background === i.id} onHover={(h) => setPreview(h && owned.has(i.id) ? { bg: i.id } : null)} onClick={() => { apply((d) => setBackground(d, i.id)); sound.tick() }} />
            ))}
          </div>
        </section>

        <section className="slot-row">
          <span className="eyebrow">Gestes · clic sur ton avatar à l’accueil</span>
          <div className="tiles">
            {byKind('emote').map((i) => (
              <Tile key={i.id} item={i} look={look} owned={owned.has(i.id)} onClick={() => play((i.pose ?? 'flex') as PoseName)} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function Bestiary() {
  const data = useStore((s) => s.data)
  const { date } = useDerived()
  const { look } = useGame()
  const bosses = useMemo(() => inventory(data, date).bosses, [data, date])
  return (
    <div className="bestiary">
      {BOSSES.filter((b) => !b.sanctuary).map((def) => {
        const wins = bosses.filter((b) => b.def.week === def.week && b.status === 'down')
        const met = bosses.some((b) => b.def.week === def.week)
        const won = wins.length > 0
        return (
          <article key={def.week} className={`beast ${won ? 'is-won' : met ? 'is-met' : 'is-unknown'}`}>
            <div className="beast-art">
              <Avatar look={bossLook(look, { def } as never)} pose={won ? 'guard' : 'stand'} shade={def.shade} reduced />
              <span className="beast-floor num">{def.week}</span>
            </div>
            <div className="beast-body">
              <h3 className="beast-name">{won || met ? def.name : '???'}</h3>
              {won ? (
                <p className="tiny faint">Vaincu {wins.length > 1 ? `${wins.length} fois` : `le ${formatDayMonth(wins[0].downDate!)}`}</p>
              ) : met ? (
                <p className="tiny faint">Croisé, pas encore vaincu. Il reviendra.</p>
              ) : (
                <p className="tiny faint">Étage {def.week} de la Tour</p>
              )}
              {won && <p className="small muted beast-taunt">« {def.taunt} »</p>}
            </div>
          </article>
        )
      })}
    </div>
  )
}

function Pages() {
  const { owned } = useGame()
  const pages = ITEMS.filter((i) => i.kind === 'page')
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div className="pages">
      {pages.map((p) => {
        const has = owned.has(p.id)
        return (
          <motion.button key={p.id} layout className={`page-card ${has ? '' : 'is-locked'} ${open === p.id ? 'is-open' : ''}`} style={style(p)} onClick={() => has && (setOpen(open === p.id ? null : p.id), sound.page())} disabled={!has}>
            <span className="page-title">{has ? p.name : 'Page manquante'}</span>
            {has ? <p className="page-text">{p.text}</p> : <span className="page-hole">?</span>}
            <span className="tiny page-r">{RARITY_LABEL[p.rarity]}</span>
          </motion.button>
        )
      })}
    </div>
  )
}

function StoryView() {
  const { elo } = useDerived()
  const reduced = useReducedMotion()
  const unlocked = chaptersUnlocked(elo)
  const [sel, setSel] = useState(unlocked - 1)
  return (
    <div className="story-view">
      <nav className="story-nav" aria-label="Chapitres">
        {CHAPTERS.map((ch, i) => {
          const open = i < unlocked
          return (
            <button key={i} className={`story-link ${sel === i ? 'is-on' : ''} ${open ? '' : 'is-locked'}`} disabled={!open} onClick={() => { setSel(i); sound.page() }}>
              <span className="num story-n">{i + 1}</span>
              <span className="grow">
                <span className="story-name">{open ? ch.title : '???'}</span>
                <span className="tiny faint">{open ? `${ch.panels.length} cases` : `Rang ${RANKS[ch.rank].name} requis`}</span>
              </span>
              {!open && <Icon name="lock" size={14} />}
            </button>
          )
        })}
      </nav>
      <ChapterPage key={sel} ch={CHAPTERS[sel]} index={sel} reduced={reduced} stagger={0.12} />
    </div>
  )
}

export function Collection() {
  const view = useUI((st) => st.collectionView)
  const setView = useUI((st) => st.openCollection)
  const { owned } = useGame()
  const counts = useMemo(() => {
    const kinds: ItemKind[] = ['gear', 'title', 'background', 'emote', 'page']
    return kinds.map((k) => {
      const all = ITEMS.filter((i) => i.kind === k)
      return { k, have: all.filter((i) => owned.has(i.id)).length, all: all.length }
    })
  }, [owned])
  const have = counts.reduce((s, c) => s + c.have, 0)
  const all = counts.reduce((s, c) => s + c.all, 0)
  const byRarity = RARITIES.map((r) => {
    const items = ITEMS.filter((i) => i.rarity === r)
    return { r, have: items.filter((i) => owned.has(i.id)).length, all: items.length }
  })

  return (
    <div className="screen col-stack">
      <Card className="coll-head">
        <CardHead icon="chest" eyebrow="Collection" title={<span><b className="num">{have}</b> / {all} objets trouvés</span>} action={<Segmented label="Vue" value={view} onChange={setView} options={[{ value: 'wardrobe', label: 'Garde-robe' }, { value: 'story', label: 'Récit' }, { value: 'bestiary', label: 'Bestiaire' }, { value: 'pages', label: 'Pages perdues' }]} />} />
        <div className="coll-stats">
          {counts.map((c) => (
            <div key={c.k}><span className="eyebrow">{KIND_LABEL[c.k]}</span><b className="num">{c.have}<small>/{c.all}</small></b></div>
          ))}
          <div className="coll-rar">
            {byRarity.map((x) => (
              <span key={x.r} style={{ '--rar': RARITY_HEX[x.r] } as React.CSSProperties}><i />{RARITY_LABEL[x.r]} <b className="num">{x.have}/{x.all}</b></span>
            ))}
          </div>
        </div>
      </Card>
      <Card>
        {view === 'wardrobe' && <Wardrobe />}
        {view === 'story' && <StoryView />}
        {view === 'bestiary' && <Bestiary />}
        {view === 'pages' && <Pages />}
      </Card>
    </div>
  )
}
