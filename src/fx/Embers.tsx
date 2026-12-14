/**
 * Gerbe de braises (Canvas 2D) : éclats d'or, de rouge et de blanc qui
 * jaillissent du centre puis retombent. Une seule boucle requestAnimationFrame,
 * arrêtée à la fin : aucun coût une fois l'effet terminé.
 */
import { useEffect, useRef } from 'react'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
}

export function Embers({ colors, count = 140, delay = 0, duration = 2600 }: {
  colors: string[]
  count?: number
  delay?: number
  duration?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      canvas.width = canvas.clientWidth * dpr
      canvas.height = canvas.clientHeight * dpr
    }
    resize()
    let raf = 0
    let start = 0
    const parts: Particle[] = []
    const spawn = () => {
      const cx = canvas.width / 2
      const cy = canvas.height * 0.42
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const speed = (2 + Math.random() * 9) * dpr
        parts.push({
          x: cx, y: cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 2.5 * dpr,
          life: 0,
          max: 50 + Math.random() * 70,
          size: (1 + Math.random() * 2.6) * dpr,
          color: colors[i % colors.length],
        })
      }
    }
    const tick = (t: number) => {
      if (!start) start = t
      const elapsed = t - start
      if (elapsed >= delay && !parts.length && elapsed < delay + 100) spawn()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'lighter'
      for (const p of parts) {
        p.life++
        p.vx *= 0.975
        p.vy = p.vy * 0.975 + 0.09 * dpr
        p.x += p.vx
        p.y += p.vy
        const k = 1 - p.life / p.max
        if (k <= 0) continue
        ctx.globalAlpha = k
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (0.6 + k * 0.6), 0, Math.PI * 2)
        ctx.fill()
      }
      if (elapsed < delay + duration) raf = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    raf = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [colors, count, delay, duration])

  return <canvas ref={ref} className="embers" aria-hidden="true" />
}
