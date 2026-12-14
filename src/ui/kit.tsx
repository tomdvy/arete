/**
 * Kit d'interface : petits composants réutilisés dans tous les écrans.
 */
import { animate, AnimatePresence, motion, useDragControls, useMotionValue, useTransform, type HTMLMotionProps } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { haptic, sound } from '../lib/feedback'
import type { Quote } from '../data/quotes'
import { Icon, type IconName } from './Icon'

// ---------------------------------------------------------------------------
// Bouton avec micro-interaction (enfoncement + son + vibration)
// ---------------------------------------------------------------------------

type BtnVariant = 'primary' | 'ghost' | 'outline' | 'quiet' | 'danger'

export function Button({
  variant = 'ghost', size, block, icon, children, onClick, className = '', ...rest
}: {
  variant?: BtnVariant
  size?: 'lg'
  block?: boolean
  icon?: IconName
} & HTMLMotionProps<'button'>) {
  return (
    <motion.button
      whileTap={{ scale: 0.965 }}
      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      className={`btn ${variant} ${size ?? ''} ${block ? 'block' : ''} ${className}`}
      onClick={(e) => {
        sound.tick()
        haptic.tap()
        onClick?.(e)
      }}
      {...rest}
    >
      {icon && <Icon name={icon} size={20} />}
      {children as ReactNode}
    </motion.button>
  )
}

export function IconButton({ icon, label, size, onClick, ...rest }: { icon: IconName; label: string; size?: 'sm' } & HTMLMotionProps<'button'>) {
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      className={`icon-btn ${size ?? ''}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        sound.tick()
        haptic.tap()
        onClick?.(e)
      }}
      {...rest}
    >
      <Icon name={icon} size={size === 'sm' ? 18 : 21} />
    </motion.button>
  )
}

// ---------------------------------------------------------------------------
// Panneau qui apparaît en glissant (entrée échelonnée)
// ---------------------------------------------------------------------------

export function Panel({ children, className = '', delay = 0, ...rest }: { delay?: number } & HTMLMotionProps<'section'>) {
  return (
    <motion.section
      className={`panel ${className}`}
      initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.section>
  )
}

export function PanelTitle({ eyebrow, title, action }: { eyebrow?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel-title">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        {title && <h3 style={{ fontSize: 17, marginTop: eyebrow ? 4 : 0 }}>{title}</h3>}
      </div>
      {action}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Compteur animé (les chiffres défilent quand ils changent)
// ---------------------------------------------------------------------------

export function Counter({ value, decimals = 0, duration = 0.9, suffix = '' }: { value: number; decimals?: number; duration?: number; suffix?: string }) {
  const mv = useMotionValue(value)
  const text = useTransform(mv, (v) => v.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      mv.set(0)
    }
    const c = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1] })
    return () => c.stop()
  }, [value, duration, mv])
  return <motion.span className="num">{text}</motion.span>
}

// ---------------------------------------------------------------------------
// Barre de progression en méandre
// ---------------------------------------------------------------------------

export function Meander({ value, thin, label }: { value: number; thin?: boolean; label?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={`meander ${thin ? 'thin' : ''}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className="fill" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      <div className="pattern" />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Stepper : gros boutons − / + et saisie directe au clavier numérique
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
  const valueRef = useRef(value)
  valueRef.current = value

  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step))
  const bump = (dir: 1 | -1) => {
    const next = clamp(Number((valueRef.current + dir * step).toFixed(3)))
    valueRef.current = next
    onChange(next)
    haptic.tap()
  }
  // Appui long : répétition qui accélère.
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
  return (
    <div className={`stepper ${compact ? 'compact' : ''}`}>
      <button
        type="button"
        className="step"
        aria-label={`Moins (${label})`}
        onPointerDown={(e) => { e.preventDefault(); startRepeat(-1) }}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        onContextMenu={(e) => e.preventDefault()}
      >
        −
      </button>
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
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        {unit && <span className="unit">{unit}</span>}
      </label>
      <button
        type="button"
        className="step"
        aria-label={`Plus (${label})`}
        onPointerDown={(e) => { e.preventDefault(); startRepeat(1) }}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        onContextMenu={(e) => e.preventDefault()}
      >
        +
      </button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Contrôle segmenté, interrupteur, case ronde
// ---------------------------------------------------------------------------

export function Segmented<T extends string>({ options, value, onChange, id }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; id: string }) {
  return (
    <div className="segmented" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? 'on' : ''}
          onClick={() => { sound.tick(); haptic.tap(); onChange(o.value) }}
        >
          {o.value === value && <motion.div layoutId={`seg-${id}`} className="seg-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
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
      onClick={() => { sound.tick(); haptic.tap(); onChange(!on) }}
    />
  )
}

export function Check({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      className={`check ${on ? 'on' : ''}`}
      whileTap={{ scale: 0.85 }}
      animate={on ? { scale: [1, 1.18, 1] } : { scale: 1 }}
      transition={{ duration: 0.35 }}
      onClick={() => {
        if (!on) { sound.done(); haptic.done() } else { sound.tick() }
        onClick()
      }}
    >
      <Icon name="check" size={17} weight={2.4} />
    </motion.button>
  )
}

// ---------------------------------------------------------------------------
// Citation
// ---------------------------------------------------------------------------

export function QuoteBlock({ quote, size }: { quote: Quote; size?: 'sm' | 'lg' }) {
  return (
    <figure style={{ margin: 0 }}>
      <blockquote className={`quote ${size ?? ''}`} style={{ margin: 0 }}>
        « {quote.text} »
      </blockquote>
      <figcaption className="quote-author">
        {quote.author ?? 'Arétè'}
        {quote.source && <span className="quote-source"> · {quote.source}</span>}
      </figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------------------
// Feuille modale (bottom sheet) : glisser vers le bas pour fermer
// ---------------------------------------------------------------------------

export function Sheet({ open, onClose, title, children, actions }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; actions?: ReactNode }) {
  const controls = useDragControls()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            dragListener={false}
            dragControls={controls}
            onDragEnd={(_, info) => { if (info.offset.y > 120 || info.velocity.y > 600) onClose() }}
          >
            <div onPointerDown={(e) => controls.start(e)} style={{ touchAction: 'none' }}>
              <div className="sheet-handle" aria-hidden="true" />
            </div>
            <div className="sheet-head" onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('button')) controls.start(e) }}>
              <div className="sheet-title">{title}</div>
              <div className="row">
                {actions}
                <IconButton icon="close" label="Fermer" size="sm" onClick={onClose} />
              </div>
            </div>
            <div className="sheet-body">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

// ---------------------------------------------------------------------------
// Statistique
// ---------------------------------------------------------------------------

export function Stat({ label, children, foot }: { label: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value num">{children}</div>
      {foot && <div className="stat-foot">{foot}</div>}
    </div>
  )
}

export function Dots({ value, total }: { value: number; total: number }) {
  return (
    <div className="dots" aria-label={`${value} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <motion.span key={i} className={`dot ${i < value ? 'on' : ''}`} initial={false} animate={i < value ? { scale: [1, 1.5, 1] } : {}} transition={{ delay: i * 0.08 }} />
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Formatage
// ---------------------------------------------------------------------------

export const kg = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 })
export const signed = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toLocaleString('fr-FR', { maximumFractionDigits: d })}`
