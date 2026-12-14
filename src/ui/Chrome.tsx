/**
 * Cadre de l'application Mac : barre latérale, barre du haut, palette de
 * commandes (⌘K), aide des raccourcis, notifications éphémères.
 */
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as A from '../core/actions'
import { backupFileName, exportBackup } from '../core/backup'
import { formatShort } from '../core/dates'
import { useDerived } from '../hooks/useDerived'
import { sound } from '../lib/feedback'
import { downloadText } from '../lib/notifications'
import { useStore } from '../store/useStore'
import { TAB_ORDER, useUI } from '../store/ui'
import { Emblem } from './Emblem'
import { Icon, type IconName } from './Icon'
import { Button, IconButton, Kbd, Modal } from './kit'
import { modeLabel } from './game'
import { MOD, TABS } from './nav'

// ---------------------------------------------------------------------------
// Barre latérale
// ---------------------------------------------------------------------------

export function Sidebar() {
  const tab = useUI((s) => s.tab)
  const setTab = useUI((s) => s.setTab)
  const openModal = useUI((s) => s.openModal)
  const d = useDerived()
  const { elo } = d

  return (
    <nav className="sidebar" aria-label="Navigation principale">
      <div className="brand">
        <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 2 L29 9 L29 23 L16 30 L3 23 L3 9 Z" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
          <path d="M9.5 21 L16 9 L22.5 21" fill="none" stroke="var(--text)" strokeWidth="2.6" strokeLinecap="square" />
        </svg>
        <div>
          <div className="brand-name">Arétè</div>
          <div className="brand-sub">muscu classée</div>
        </div>
      </div>

      <div className="nav">
        {TAB_ORDER.map((id, i) => {
          const t = TABS[id]
          const on = tab === id
          return (
            <button
              key={id}
              className={`nav-item ${on ? 'on' : ''}`}
              aria-current={on ? 'page' : undefined}
              onClick={() => { if (!on) { sound.tick(); setTab(id) } }}
            >
              {on && <motion.span layoutId="nav-on" className="nav-on" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              <Icon name={t.icon} size={18} weight={on ? 2 : 1.6} />
              <span className="grow">{t.label}</span>
              <span className="nav-key num">{i + 1}</span>
            </button>
          )
        })}
      </div>

      <button className="side-rank" onClick={() => setTab('career')} aria-label={`Rang ${elo.tier.label}, ${elo.current.pr} PR`}>
        <Emblem tier={elo.tier} size={46} glow={false} />
        <div className="grow">
          <div className="side-rank-name">{elo.tier.label}</div>
          <div className="side-rank-bar"><span style={{ width: `${elo.current.pr}%` }} /></div>
          <div className="tiny faint num">{elo.current.pr} / 100 PR</div>
        </div>
      </button>

      <div className="side-foot">
        <button className="side-link" onClick={() => openModal({ id: 'palette' })}>
          <Icon name="search" size={16} /> <span className="grow">Commandes</span> <Kbd>{MOD}K</Kbd>
        </button>
        <button className="side-link" onClick={() => openModal({ id: 'settings' })}>
          <Icon name="settings" size={16} /> <span className="grow">Réglages</span> <Kbd>{MOD},</Kbd>
        </button>
      </div>
    </nav>
  )
}

// ---------------------------------------------------------------------------
// Barre du haut
// ---------------------------------------------------------------------------

export function TopBar() {
  const d = useDerived()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const tab = useUI((s) => s.tab)
  const { openModal, setWorkoutOpen } = useUI()
  const active = data.active
  const dateLabel = formatShort(d.date)

  return (
    <header className="topbar">
      <div className="grow topbar-title">
        <h1 className="screen-name">{TABS[tab].label}</h1>
        <span className="topbar-meta">
          {dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
          <i className="sep" />
          {d.plan.started ? <>Saison {d.plan.cycle} · semaine <span className="num">{d.plan.week}</span>/12 · {d.plan.plan.phase}</> : <>Saison 1 dans {d.plan.daysUntilStart} j</>}
        </span>
      </div>

      <div className="topbar-stats">
        <span className={`hud-stat ${d.reg.current > 0 ? 'hot' : ''}`} title="Série de semaines complètes">
          <Icon name="flame" size={16} /> <b className="num">{d.reg.current}</b>
        </span>
        <span className="hud-stat" title="Boucliers disponibles">
          <Icon name="shield" size={16} /> <b className="num">{d.reg.trucesAvailable}</b>
        </span>
        <IconButton
          icon={data.settings.sound ? 'volume' : 'mute'}
          label={data.settings.sound ? 'Couper le son' : 'Activer le son'}
          size="sm"
          onClick={() => apply((x) => A.updateSettings(x, { sound: !x.settings.sound }))}
        />
      </div>

      {active ? (
        <Button variant="primary" className="launch live" icon="play" onClick={() => setWorkoutOpen(true)}>
          <span className="live-dot" /> Match {active.type} en cours
        </Button>
      ) : (
        <Button variant="primary" className="launch" icon="play" kbd="L" onClick={() => openModal({ id: 'lobby' })}>
          Lancer
        </Button>
      )}
    </header>
  )
}

// ---------------------------------------------------------------------------
// Palette de commandes (⌘K)
// ---------------------------------------------------------------------------

interface Command {
  id: string
  label: string
  group: string
  icon: IconName
  hint?: string
  run: () => void
}

export function CommandPalette() {
  const open = useUI((s) => s.modal?.id === 'palette')
  const close = useUI((s) => s.closeModal)
  // Le contenu n'est monté que fenêtre ouverte : la recherche repart de zéro à chaque fois.
  return (
    <Modal open={open} onClose={close} title="Commandes" size="md">
      <PaletteBody />
    </Modal>
  )
}

function PaletteBody() {
  const ui = useUI()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    requestAnimationFrame(() => input.current?.focus())
  }, [])

  const commands = useMemo<Command[]>(() => {
    const go = (fn: () => void) => () => { ui.closeModal(); fn() }
    const list: Command[] = [
      data.active
        ? { id: 'resume', label: `Reprendre le match ${modeLabel(data.active.type)}`, group: 'Match', icon: 'play', run: go(() => ui.setWorkoutOpen(true)) }
        : { id: 'lobby', label: 'Lancer un match', group: 'Match', icon: 'play', hint: 'L', run: () => ui.openModal({ id: 'lobby' }) },
      { id: 'weigh', label: 'Me peser', group: 'Saisie rapide', icon: 'scale', hint: 'P', run: () => ui.openModal({ id: 'weigh' }) },
      { id: 'hs', label: 'Chrono de handstand', group: 'Saisie rapide', icon: 'handstand', run: go(() => ui.setTab('balance')) },
      ...TAB_ORDER.map((t, i): Command => ({ id: `tab-${t}`, label: `Aller à ${TABS[t].label}`, group: 'Navigation', icon: TABS[t].icon, hint: String(i + 1), run: go(() => ui.setTab(t)) })),
      { id: 'settings', label: 'Réglages', group: 'Application', icon: 'settings', hint: `${MOD},`, run: () => ui.openModal({ id: 'settings' }) },
      { id: 'keys', label: 'Raccourcis clavier', group: 'Application', icon: 'keyboard', hint: '?', run: () => ui.openModal({ id: 'shortcuts' }) },
      {
        id: 'sound', label: data.settings.sound ? 'Couper le son' : 'Activer le son', group: 'Application', icon: data.settings.sound ? 'mute' : 'volume',
        run: go(() => apply((x) => A.updateSettings(x, { sound: !x.settings.sound }))),
      },
      {
        id: 'motion', label: data.settings.motion === 'reduced' ? 'Animations complètes' : 'Mouvement réduit', group: 'Application', icon: 'sparkle',
        run: go(() => apply((x) => A.updateSettings(x, { motion: x.settings.motion === 'reduced' ? 'auto' : 'reduced' }))),
      },
      {
        id: 'export', label: 'Exporter une sauvegarde', group: 'Application', icon: 'download',
        run: go(() => { downloadText(backupFileName(), exportBackup(data), 'application/json'); ui.toast('Sauvegarde téléchargée', 'download') }),
      },
    ]
    return list
  }, [data, ui, apply])

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const filtered = q ? commands.filter((c) => norm(c.label + ' ' + c.group).includes(norm(q))) : commands
  const current = Math.min(sel, Math.max(filtered.length - 1, 0))

  return (
      <div className="palette">
        <div className="palette-input">
          <Icon name="search" size={18} />
          <input
            ref={input}
            value={q}
            placeholder="Tape une commande…"
            aria-label="Rechercher une commande"
            onChange={(e) => { setQ(e.target.value); setSel(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, filtered.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)) }
              if (e.key === 'Enter') { e.preventDefault(); filtered[current]?.run() }
            }}
          />
        </div>
        <div className="palette-list" role="listbox" aria-label="Commandes">
          {filtered.length === 0 && <p className="faint small" style={{ padding: 14 }}>Aucune commande.</p>}
          {filtered.map((c, i) => (
            <button
              key={c.id}
              role="option"
              aria-selected={i === current}
              className={`palette-item ${i === current ? 'on' : ''}`}
              onMouseMove={() => setSel(i)}
              onClick={c.run}
            >
              <Icon name={c.icon} size={17} />
              <span className="grow">{c.label}</span>
              <span className="tiny faint">{c.group}</span>
              {c.hint && <Kbd>{c.hint}</Kbd>}
            </button>
          ))}
        </div>
      </div>
  )
}

// ---------------------------------------------------------------------------
// Aide : raccourcis clavier
// ---------------------------------------------------------------------------

export function ShortcutsModal() {
  const modal = useUI((s) => s.modal)
  const close = useUI((s) => s.closeModal)
  const groups: [string, [string, string][]][] = [
    ['Partout', [[`${MOD} K`, 'Palette de commandes'], ['1 – 7', 'Changer d’onglet'], ['L', 'Lancer un match'], ['P', 'Me peser'], [`${MOD} ,`, 'Réglages'], ['?', 'Cette aide'], ['Échap', 'Fermer / passer une animation']]],
    ['Pendant un match', [['Espace', 'Valider la série (lance le repos)'], ['S', 'Passer le repos'], ['↑ ↓', 'Choisir la série'], ['← →', 'Exercice précédent / suivant'], ['+ −', 'Charge'], ['] [', 'Répétitions'], [`${MOD} ↩`, 'Terminer le match'], ['Échap', 'Réduire le match']]],
  ]
  return (
    <Modal open={modal?.id === 'shortcuts'} onClose={close} title="Raccourcis clavier" eyebrow="Clavier" size="md">
      <div className="shortcuts">
        {groups.map(([title, keys]) => (
          <div key={title}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>{title}</div>
            {keys.map(([k, label]) => (
              <div key={k} className="row between shortcut">
                <span className="small muted">{label}</span>
                <Kbd>{k}</Kbd>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Notifications éphémères
// ---------------------------------------------------------------------------

export function Toasts() {
  const toasts = useUI((s) => s.toasts)
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className={`toast ${t.tone ?? ''}`}
            layout
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {t.icon && <Icon name={t.icon as IconName} size={17} />}
            <span>{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
