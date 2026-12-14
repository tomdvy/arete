/**
 * Courbe temporelle en SVG, faite main (légère, stylée, interactive).
 *
 * - une série principale (trait 2 px, marqueur final avec anneau),
 * - des points secondaires discrets (ex. pesées brutes),
 * - une zone (ex. rythme idéal 0,3–0,5 kg/sem),
 * - une ligne de référence (ex. objectif 62 kg),
 * - réticule + info-bulle au toucher / survol,
 * - tableau de données accessible pour les lecteurs d'écran.
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { diffDays, formatDayMonth } from '../core/dates'
import type { ISODate } from '../core/types'

export interface Point {
  date: ISODate
  value: number
}

interface Props {
  series: Point[]
  seriesLabel: string
  dots?: Point[]
  band?: { date: ISODate; low: number; high: number }[]
  bandLabel?: string
  reference?: { value: number; label: string }
  unit: string
  decimals?: number
  height?: number
  color?: string
  /** Forcer le début de l'axe X (ex. date de départ). */
  from?: ISODate
  to?: ISODate
  formatValue?: (v: number) => string
}

const PAD = { top: 18, right: 52, bottom: 26, left: 8 }

export function LineChart({
  series, seriesLabel, dots = [], band = [], bandLabel, reference, unit, decimals = 1, height = 210,
  color = 'var(--data-blue)', from, to, formatValue,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(340)
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(200, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fmt = formatValue ?? ((v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: decimals }))

  const geo = useMemo(() => {
    const dates = [...series.map((p) => p.date), ...dots.map((p) => p.date), ...(from ? [from] : []), ...(to ? [to] : [])].sort()
    const x0 = dates[0] ?? from ?? '2027-01-01'
    const x1 = dates[dates.length - 1] ?? x0
    const span = Math.max(diffDays(x0, x1), 7)
    const visibleBand = band.filter((b) => b.date >= x0 && diffDays(x0, b.date) <= span)
    const values = [
      ...series.map((p) => p.value), ...dots.map((p) => p.value),
      ...visibleBand.flatMap((b) => [b.low, b.high]),
      ...(reference ? [reference.value] : []),
    ]
    let lo = Math.min(...values)
    let hi = Math.max(...values)
    if (!Number.isFinite(lo)) { lo = 0; hi = 1 }
    const pad = Math.max((hi - lo) * 0.12, 0.5)
    lo -= pad
    hi += pad
    const iw = width - PAD.left - PAD.right
    const ih = height - PAD.top - PAD.bottom
    const sx = (d: ISODate) => PAD.left + (diffDays(x0, d) / span) * iw
    const sy = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * ih
    // 3 graduations rondes.
    const step = niceStep((hi - lo) / 3)
    const ticks: number[] = []
    for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(Number(t.toFixed(4)))
    return { x0, x1, span, sx, sy, ticks, visibleBand, iw, ih }
  }, [series, dots, band, reference, width, height, from, to])

  const { sx, sy } = geo
  const path = series.map((p, i) => `${i ? 'L' : 'M'}${sx(p.date).toFixed(1)},${sy(p.value).toFixed(1)}`).join('')
  const bandPath = geo.visibleBand.length > 1
    ? `M${geo.visibleBand.map((b) => `${sx(b.date)},${sy(b.high)}`).join('L')}L${[...geo.visibleBand].reverse().map((b) => `${sx(b.date)},${sy(b.low)}`).join('L')}Z`
    : ''
  const last = series[series.length - 1]

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!series.length) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    let best = 0
    series.forEach((p, i) => { if (Math.abs(sx(p.date) - x) < Math.abs(sx(series[best].date) - x)) best = i })
    setHover(best)
  }
  const h = hover !== null ? series[hover] : null

  return (
    <div ref={wrap} style={{ position: 'relative', width: '100%' }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`${seriesLabel} : ${series.length} points`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        style={{ display: 'block', touchAction: 'pan-y' }}
      >
        <defs>
          <pattern id="band-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="rgba(191,148,71,0.12)" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(191,148,71,0.25)" strokeWidth="1" />
          </pattern>
          <linearGradient id="line-fade" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Grille horizontale discrète + graduations à droite */}
        {geo.ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={sy(t)} y2={sy(t)} stroke="rgba(242,238,230,0.07)" />
            <text x={width - PAD.right + 8} y={sy(t) + 4} fontSize="11" fill="var(--marble-3)" className="num">{fmt(t)}</text>
          </g>
        ))}

        {/* Zone de rythme idéal */}
        {bandPath && <path d={bandPath} fill="url(#band-hatch)" />}

        {/* Ligne de référence (objectif) */}
        {reference && (
          <g>
            <line x1={PAD.left} x2={width - PAD.right} y1={sy(reference.value)} y2={sy(reference.value)} stroke="var(--gold)" strokeDasharray="2 5" strokeLinecap="round" strokeWidth="1.5" />
            <text x={PAD.left + 2} y={sy(reference.value) - 6} fontSize="11" fill="var(--gold-light)" fontWeight="600">{reference.label}</text>
          </g>
        )}

        {/* Points secondaires */}
        {dots.map((p, i) => <circle key={i} cx={sx(p.date)} cy={sy(p.value)} r="2.5" fill="rgba(242,238,230,0.35)" />)}

        {/* Série principale */}
        {series.length > 1 && (
          <path d={`${path}L${sx(last.date)},${PAD.top + geo.ih}L${sx(series[0].date)},${PAD.top + geo.ih}Z`} fill="url(#line-fade)" />
        )}
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {last && (
          <>
            <circle cx={sx(last.date)} cy={sy(last.value)} r="6" fill={color} stroke="var(--obsidian-2)" strokeWidth="2" />
            {hover === null && (
              <text x={Math.min(sx(last.date), width - PAD.right - 4)} y={sy(last.value) - 12} textAnchor="end" fontSize="12.5" fontWeight="700" fill="var(--marble)" className="num">
                {fmt(last.value)} {unit}
              </text>
            )}
          </>
        )}

        {/* Axe X : début et fin */}
        <text x={PAD.left} y={height - 6} fontSize="11" fill="var(--marble-3)">{formatDayMonth(geo.x0)}</text>
        <text x={width - PAD.right} y={height - 6} fontSize="11" fill="var(--marble-3)" textAnchor="end">{formatDayMonth(geo.x1)}</text>

        {/* Réticule */}
        {h && (
          <g pointerEvents="none">
            <line x1={sx(h.date)} x2={sx(h.date)} y1={PAD.top} y2={PAD.top + geo.ih} stroke="rgba(242,238,230,0.35)" strokeDasharray="3 3" />
            <circle cx={sx(h.date)} cy={sy(h.value)} r="6" fill={color} stroke="var(--marble)" strokeWidth="2" />
          </g>
        )}
      </svg>

      {h && (
        <div
          className="chart-tip"
          style={{
            left: Math.min(Math.max(sx(h.date) - 70, 0), width - 140),
            top: Math.max(sy(h.value) - 62, 0),
          }}
        >
          <div className="tiny muted">{formatDayMonth(h.date)}</div>
          <div className="num" style={{ fontWeight: 700 }}>{fmt(h.value)} {unit}</div>
        </div>
      )}

      {bandLabel && bandPath && (
        <div className="row tiny muted" style={{ marginTop: 6, gap: 14 }}>
          <span className="row" style={{ gap: 6 }}><span className="legend-swatch" style={{ background: color }} />{seriesLabel}</span>
          <span className="row" style={{ gap: 6 }}><span className="legend-swatch hatch" />{bandLabel}</span>
        </div>
      )}

      <table className="visually-hidden">
        <caption>{seriesLabel}</caption>
        <tbody>
          {series.map((p) => <tr key={p.date}><td>{p.date}</td><td>{fmt(p.value)} {unit}</td></tr>)}
        </tbody>
      </table>
    </div>
  )
}

function niceStep(raw: number): number {
  const pow = 10 ** Math.floor(Math.log10(raw || 1))
  const n = raw / pow
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow
}
