/**
 * Courbe d'elo : une valeur par jour (palier × 100 + PR).
 *
 * - lignes horizontales aux changements de division, étiquetées ;
 * - marqueurs : pertes (triangle vers le bas, rouge), promotions (losange, or),
 *   bouclier utilisé (carré, cyan) ;
 * - réticule et info-bulle au survol ;
 * - tableau caché pour les lecteurs d'écran.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { diffDays, formatDayMonth } from '../core/dates'
import type { EloStep } from '../core/elo'
import type { ISODate } from '../core/types'
import { TIERS } from '../core/xp'

export function EloChart({
  history, steps, height = 240, compact,
}: {
  history: { date: ISODate; elo: number }[]
  steps: EloStep[]
  height?: number
  compact?: boolean
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const PAD = compact ? { top: 10, right: 8, bottom: 8, left: 8 } : { top: 16, right: 64, bottom: 26, left: 8 }
  const geo = useMemo(() => {
    const x0 = history[0]?.date
    const span = Math.max(history.length - 1, 1)
    const values = history.map((h) => h.elo)
    let lo = Math.min(...values)
    let hi = Math.max(...values)
    if (!Number.isFinite(lo)) { lo = 0; hi = 100 }
    // On cadre sur des divisions entières, avec un peu d'air.
    lo = Math.max(0, Math.floor((lo - 10) / 100) * 100)
    hi = Math.ceil((hi + 10) / 100) * 100
    const iw = width - PAD.left - PAD.right
    const ih = height - PAD.top - PAD.bottom
    const sx = (d: ISODate) => PAD.left + (x0 ? diffDays(x0, d) / span : 0) * iw
    const sy = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * ih
    const lines: number[] = []
    for (let v = lo; v <= hi; v += 100) lines.push(v)
    return { lo, hi, sx, sy, iw, ih, lines }
  }, [history, width, height, PAD.left, PAD.right, PAD.top, PAD.bottom])

  if (history.length < 2) {
    return <div ref={wrap} className="chart-empty faint small">La courbe d’elo apparaît après ton premier match.</div>
  }

  const { sx, sy } = geo
  const path = history.map((p, i) => `${i ? 'L' : 'M'}${sx(p.date).toFixed(1)},${sy(p.elo).toFixed(1)}`).join('')
  const area = `${path}L${sx(history.at(-1)!.date)},${PAD.top + geo.ih}L${sx(history[0].date)},${PAD.top + geo.ih}Z`
  const markers = compact ? [] : steps.filter((s) => s.date >= history[0].date && (s.after.elo < s.before.elo || s.after.tierIndex > s.before.tierIndex || s.kind === 'shield'))
  const h = hover !== null ? history[hover] : null
  const last = history.at(-1)!

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left - PAD.left
    const i = Math.round((x / geo.iw) * (history.length - 1))
    setHover(Math.max(0, Math.min(history.length - 1, i)))
  }
  const labelOf = (elo: number) => {
    const t = TIERS[Math.min(Math.floor(elo / 100), TIERS.length - 1)]
    return `${t.label} · ${elo - t.index * 100} PR`
  }

  return (
    <div ref={wrap} className="elo-chart" style={{ position: 'relative' }}>
      <svg width={width} height={height} role="img" aria-label={`Courbe d’elo, ${history.length} jours`} onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="elo-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {!compact && geo.lines.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={width - PAD.right} y1={sy(v)} y2={sy(v)} stroke="var(--line)" strokeDasharray={v % 300 === 0 ? undefined : '2 4'} />
            {v < geo.hi && TIERS[v / 100] && (
              <text x={width - PAD.right + 8} y={sy(v) - 4} fontSize="10.5" fill="var(--text-3)" fontFamily="var(--font-display)" letterSpacing="0.06em">
                {TIERS[v / 100].label.toUpperCase()}
              </text>
            )}
          </g>
        ))}

        <path d={area} fill="url(#elo-fill)" />
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {markers.map((s) => {
          const x = sx(s.date)
          const y = sy(s.after.elo)
          if (s.kind === 'shield') return <rect key={s.id} x={x - 4} y={y - 4} width="8" height="8" fill="var(--accent)" stroke="var(--surface-1)" strokeWidth="2" />
          if (s.after.tierIndex > s.before.tierIndex) return <path key={s.id} d={`M${x} ${y - 7} L${x + 6} ${y} L${x} ${y + 7} L${x - 6} ${y} Z`} fill="var(--gold)" stroke="var(--surface-1)" strokeWidth="2" />
          return <path key={s.id} d={`M${x - 5} ${y - 3} L${x + 5} ${y - 3} L${x} ${y + 5} Z`} fill="var(--loss)" stroke="var(--surface-1)" strokeWidth="1.5" />
        })}

        <circle cx={sx(last.date)} cy={sy(last.elo)} r={compact ? 3.5 : 5} fill="var(--accent)" stroke="var(--surface-1)" strokeWidth="2" />

        {!compact && (
          <>
            <text x={PAD.left} y={height - 6} fontSize="11" fill="var(--text-3)">{formatDayMonth(history[0].date)}</text>
            <text x={width - PAD.right} y={height - 6} fontSize="11" fill="var(--text-3)" textAnchor="end">{formatDayMonth(last.date)}</text>
          </>
        )}

        {h && (
          <g pointerEvents="none">
            <line x1={sx(h.date)} x2={sx(h.date)} y1={PAD.top} y2={PAD.top + geo.ih} stroke="var(--line-3)" strokeDasharray="3 3" />
            <circle cx={sx(h.date)} cy={sy(h.elo)} r="5" fill="var(--accent)" stroke="var(--text)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(sx(h.date) - 80, 0), width - 170), top: Math.max(sy(h.elo) - 64, 0) }}>
          <div className="tiny faint">{formatDayMonth(h.date)}</div>
          <div className="num" style={{ fontWeight: 600 }}>{labelOf(h.elo)}</div>
        </div>
      )}
      <table className="visually-hidden">
        <caption>Historique de l’elo</caption>
        <tbody>{history.filter((_, i) => i % 7 === 0 || i === history.length - 1).map((p) => <tr key={p.date}><td>{p.date}</td><td>{labelOf(p.elo)}</td></tr>)}</tbody>
      </table>
    </div>
  )
}
