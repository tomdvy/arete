/**
 * Kit d'interface HUD : boutons, cartes, barres, champs, fenêtres modales.
 * Tous les écrans sont construits avec ces briques.
 */
import { animate, AnimatePresence, motion, useMotionValue, useTransform, type HTMLMotionProps } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { haptic, sound } from '../lib/feedback'
import type { Quote } from '../data/quotes'
import { Icon, type IconName } from './Icon'

// ---------------------------------------------------------------------------
// Boutons
// ---------------------------------------------------------------------------

type BtnVariant = 'primary' | 'ghost' | 'outline' | 'quiet' | 'danger' | 'gold'

/** Bouton : clic sonore discret, raccourci clavier affiché à droite (`kbd`). */
export function Button({
  variant = 'ghost', size, block, icon, kbd, children, onClick, className = '', ...rest
}: {
  variant?: BtnVariant
  size?: 'sm' | 'lg' | 'xl'
  block?: boolean
  icon?: IconName
  kbd?: string
  children?: ReactNode
} & Omit<HTMLMotionProps<'button'>, 'children'>) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 700, damping: 32 }}
      className={`btn ${variant} ${size ?? ''} ${block ? 'block' : ''} ${className}`}
      onClick={(e) => {
        sound.tick()
        haptic.tap()
        onClick?.(e)
      }}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : size === 'xl' ? 22 : 18} weight={1.9} />}
      <span className="btn-label">{children}</span>
      {kbd && <Kbd>{kbd}</Kbd>}
    </motion.button>
  )
}

export function IconButton({ icon, label, size, active, onClick, className = '', ...rest }: { icon: IconName; label: string; size?: 'sm'; active?: boolean } & HTMLMotionProps<'button'>) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      className={`icon-btn ${size ?? ''} ${active ? 'on' : ''} ${className}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        sound.tick()
        onClick?.(e)
      }}
      {...rest}
    >
      <Icon name={icon} size={size === 'sm' ? 16 : 19} />
    </motion.button>
  )
}

/** Touche de clavier (⌘, K, Espace…). */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>
}

// ---------------------------------------------------------------------------
// Cartes HUD (angles coupés, entrée échelonnée)
// ---------------------------------------------------------------------------

type CardTone = 'default' | 'raised' | 'accent' | 'gold' | 'loss' | 'win'

export function Card({
  children, className = '', tone = 'default', delay = 0, hud, ...rest
}: { tone?: CardTone; delay?: number; hud?: boolean; children?: ReactNode } & Omit<HTMLMotionProps<'section'>, 'children'>) {
  return (
    <motion.section
      className={`card tone-${tone} ${hud ? 'hud' : ''} ${className}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: [0.2, 0.8, 0.2, 1] }}
      {...rest}
    >
      {hud && <span className="hud-corners" aria-hidden="true" />}
      {children}
    </motion.section>
  )
}

export function CardHead({ eyebrow, title, action, icon }: { eyebrow?: ReactNode; title?: ReactNode; action?: ReactNode; icon?: IconName }) {
  return (
    <header className="card-head">
      <div className="row grow" style={{ gap: 10 }}>
        {icon && <span className="card-icon"><Icon name={icon} size={17} /></span>}
        <div className="grow">
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          {title && <h3 className="card-title">{title}</h3>}
        </div>
      </div>
      {action}
    </header>
  )
}

// ---------------------------------------------------------------------------
// Compteur animé (les chiffres défilent quand ils changent)
// ---------------------------------------------------------------------------

export function Counter({ value, decimals = 0, duration = 0.8, prefix = '', suffix = '', from }: { value: number; decimals?: number; duration?: number; prefix?: string; suffix?: string; from?: number }) {
  const mv = useMotionValue(from ?? value)
  const text = useTransform(mv, (v) => prefix + v.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix)
  useEffect(() => {
    const c = animate(mv, value, { duration, ease: [0.2, 0.8, 0.2, 1] })
    return () => c.stop()
  }, [value, duration, mv])
  return <motion.span className="num">{text}</motion.span>
}

// ---------------------------------------------------------------------------
// Barre de progression segmentée
// ---------------------------------------------------------------------------

type BarTone = 'accent' | 'gold' | 'win' | 'loss' | 'rank'

/**
 * Barre HUD : remplissage animé, graduations (`ticks`, de 0 à 1),
 * jalons nommés (`marks`) et couleur de rang possible (`color`).
 */
export function Bar({
  value, tone = 'accent', label, ticks = 10, color, marks, thin, glow,
}: {
  value: number
  tone?: BarTone
  label: string
  ticks?: number
  color?: string
  marks?: { at: number; label: string; on?: boolean }[]
  thin?: boolean
  glow?: boolean
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={`bar ${thin ? 'thin' : ''} tone-${tone} ${glow ? 'glow' : ''}`} style={color ? ({ '--bar': color } as React.CSSProperties) : undefined}>
      <div className="bar-track" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <motion.div className="bar-fill" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
        {ticks > 1 && <div className="bar-ticks" style={{ backgroundSize: `${100 / ticks}% 100%` }} />}
      </div>
      {marks && (
        <div className="bar-marks">
          {marks.map((m) => (
            <span key={m.label} className={`bar-mark ${m.on ? 'on' : ''}`} style={{ left: `${m.at * 100}%` }}>
              <i />{m.label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Stepper : − / + (appui long qui accélère), saisie directe, flèches du clavier
// ---------------------------------------------------------------------------

export function Stepper({
  value, onChange, step, min = 0, max = 999, unit, decimals = 0, compact, label,
}: {
  value: number
  onChange: (v: number) => void
  step: number
  min?: number
  max?: number
  unit?: string
  decimals?: number
  compact?: boolean
  label: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const repeat = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Valeur la plus récente, lue par la répétition (appui long) sans la relancer.
  const valueRef = useRef(value)
  useLayoutEffect(() => { valueRef.current = value }, [value])

  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step))
  const bump = (dir: 1 | -1) => {
    const next = clamp(Number((valueRef.current + dir * step).toFixed(3)))
    valueRef.current = next
    onChange(next)
    haptic.tap()
  }
  const startRepeat = (dir: 1 | -1) => {
    bump(dir)
    let delay = 380
    const loop = () => {
      bump(dir)
      delay = Math.max(60, delay * 0.8)
      repeat.current = setTimeout(loop, delay)
    }
    repeat.current = setTimeout(loop, delay)
  }
  const stopRepeat = () => {
    if (repeat.current) clearTimeout(repeat.current)
    repeat.current = null
  }
  useEffect(() => stopRepeat, [])

  const shown = draft ?? value.toLocaleString('fr-FR', { maximumFractionDigits: decimals })
  const stepBtn = (dir: 1 | -1) => (
    <button
      type="button"
      className="step"
      tabIndex={-1}
      aria-label={`${dir > 0 ? 'Plus' : 'Moins'} (${label})`}
      onPointerDown={(e) => { e.preventDefault(); startRepeat(dir) }}
      onPointerUp={stopRepeat}
      onPointerLeave={stopRepeat}
      onPointerCancel={stopRepeat}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Icon name={dir > 0 ? 'plus' : 'minus'} size={compact ? 15 : 18} weight={2.2} />
    </button>
  )
  return (
    <div className={`stepper ${compact ? 'compact' : ''}`}>
      {stepBtn(-1)}
      <label className="value">
        <span className="visually-hidden">{label}</span>
        <input
          className="num"
          inputMode={decimals ? 'decimal' : 'numeric'}
          value={shown}
          onFocus={(e) => { setDraft(String(value).replace('.', ',')); requestAnimationFrame(() => e.target.select()) }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const n = Number((draft ?? '').replace(',', '.'))
            if (draft !== null && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)))
            setDraft(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); (e.target as HTMLInputElement).blur() }
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault()
              setDraft(null)
              bump(e.key === 'ArrowUp' ? 1 : -1)
            }
          }}
        />
        {unit && <span className="unit">{unit}</span>}
      </label>
      {stepBtn(1)}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Contrôle segmenté, interrupteur, case à cocher
// ---------------------------------------------------------------------------

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const id = useId()
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? 'on' : ''}
          onClick={() => { sound.tick(); onChange(o.value) }}
        >
          {o.value === value && <motion.span layoutId={`seg-${id}`} className="seg-pill" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`switch ${on ? 'on' : ''}`}
      onClick={() => { sound.tick(); onChange(!on) }}
    />
  )
}

export function Check({ on, onClick, label, size }: { on: boolean; onClick: () => void; label: string; size?: 'lg' }) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      className={`check ${on ? 'on' : ''} ${size ?? ''}`}
      whileTap={{ scale: 0.85 }}
      animate={on ? { scale: [1, 1.2, 1] } : { scale: 1 }}
      transition={{ duration: 0.3 }}
      onClick={() => {
        if (!on) { sound.done(); haptic.done() } else { sound.tick() }
        onClick()
      }}
    >
      <Icon name="check" size={size === 'lg' ? 18 : 14} weight={2.8} />
    </motion.button>
  )
}

/** Pastilles (séances de la semaine, tenues…). */
export function Pips({ value, total, tone = 'accent' }: { value: number; total: number; tone?: 'accent' | 'gold' | 'win' }) {
  return (
    <div className={`pips tone-${tone}`} aria-label={`${value} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <motion.span key={i} className={`pip ${i < value ? 'on' : ''}`} initial={false} animate={i < value ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ delay: i * 0.06 }} />
      ))}
    </div>
  )
}

export function Tag({ children, tone, icon }: { children: ReactNode; tone?: 'accent' | 'gold' | 'win' | 'loss' | 'warn'; icon?: IconName }) {
  return (
    <span className={`tag ${tone ?? ''}`}>
      {icon && <Icon name={icon} size={12} weight={2} />}
      {children}
    </span>
  )
}

/** Statistique : libellé, grande valeur en chiffres tabulaires, pied facultatif. */
export function Stat({ label, children, foot, tone }: { label: string; children: ReactNode; foot?: ReactNode; tone?: 'win' | 'loss' | 'gold' | 'accent' }) {
  return (
    <div className="stat">
      <div className="eyebrow">{label}</div>
      <div className={`stat-value num ${tone ?? ''}`}>{children}</div>
      {foot && <div className="stat-foot">{foot}</div>}
    </div>
  )
}

/** Variation de PR signée, toujours avec signe et libellé (jamais la couleur seule). */
export function Delta({ value, unit = 'PR', size }: { value: number; unit?: string; size?: 'lg' }) {
  const tone = value > 0 ? 'win' : value < 0 ? 'loss' : 'faint'
  return (
    <span className={`delta num ${tone} ${size ?? ''}`}>
      {value > 0 ? '+' : value < 0 ? '−' : '±'}{Math.abs(value)} {unit}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Citation
// ---------------------------------------------------------------------------

export function QuoteBlock({ quote, size }: { quote: Quote; size?: 'sm' | 'lg' }) {
  return (
    <figure className={`quote ${size ?? ''}`}>
      <blockquote>« {quote.text} »</blockquote>
      <figcaption>
        {quote.author ? (
          <>
            <span className="quote-author">{quote.author}</span>
            {quote.source && <span className="quote-source"> · {quote.source}</span>}
          </>
        ) : (
          <span className="quote-author faint">Arétè</span>
        )}
      </figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Fenêtre modale centrée (Échap ou clic à côté pour fermer)
// ---------------------------------------------------------------------------

export function Modal({
  open, onClose, title, eyebrow, children, actions, size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  eyebrow?: ReactNode
  children: ReactNode
  actions?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    // Focus dans la fenêtre (accessibilité clavier), rendu à la fermeture.
    requestAnimationFrame(() => box.current?.focus())
    return () => {
      window.removeEventListener('keydown', onKey, true)
      previous?.focus?.()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="modal-backdrop" onClick={onClose} />
          <motion.div
            ref={box}
            className={`modal ${size}`}
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <header className="modal-head">
              <div className="grow">
                {eyebrow && <div className="eyebrow">{eyebrow}</div>}
                <h2 className="modal-title">{title}</h2>
              </div>
              {actions}
              <IconButton icon="close" label="Fermer (Échap)" size="sm" onClick={onClose} />
            </header>
            <div className="modal-body">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Message vide : jamais une simple absence, toujours une piste. */
export function Empty({ icon = 'info', children }: { icon?: IconName; children: ReactNode }) {
  return (
    <div className="empty">
      <Icon name={icon} size={20} />
      <p>{children}</p>
    </div>
  )
}
