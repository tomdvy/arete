/**
 * Visite d'introduction : « Le Temple ».
 *
 * Le défilement pilote la caméra (GSAP ScrollTrigger, mode « scrub ») :
 * parvis → portes (qui s'ouvrent) → nef → chaque section de l'application →
 * sanctuaire. À chaque arrêt, une carte explique ce que la station représente
 * dans l'application, avec une inscription grecque traduite ou une citation
 * vérifiée.
 *
 * Fonctionnement :
 * - un conteneur plein écran défilant (`.intro-scroller`) contient une piste
 *   très haute ; la progression du défilement (0 → 1) est convertie en
 *   progression de caméra (0 → 7) ;
 * - `scrub` ajoute une inertie (la caméra « rattrape » le doigt) et `snap`
 *   aimante le défilement sur la station la plus proche ;
 * - la carte affichée est déduite de `rig.progress` à chaque image (ticker
 *   GSAP), sans re-rendu React tant que la station ne change pas ;
 * - les calques d'interface au-dessus du défilement laissent passer les gestes
 *   (pointer-events: none), sauf les boutons.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as A from '../core/actions'
import { currentStage, STAGES } from '../core/handstand'
import { currentWeight } from '../core/weight'
import { QUOTES_BY_ID } from '../data/quotes'
import { useDerived } from '../hooks/useDerived'
import { haptic, sound } from '../lib/feedback'
import { rig, wake } from '../scene/rig'
import { STATIONS } from '../scene/route'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Button, QuoteBlock } from '../ui/kit'
import { kg } from '../ui/format'

gsap.registerPlugin(ScrollTrigger)
// La barre d'adresse mobile qui apparaît/disparaît ne doit pas tout recalculer.
ScrollTrigger.config({ ignoreMobileResize: true })

const LAST = STATIONS.length - 1
/** Hauteur de défilement par station, en hauteurs d'écran. */
const SCREENS_PER_STATION = 1.15
/** En deçà de cette distance d'une station, sa carte s'affiche. */
const SHOW_WITHIN = 0.24

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Inscription grecque, avec sa traduction et sa source. */
interface Inscription {
  greek: string
  french: string
  source: string
}

/**
 * Les quatre maximes gravées dans la nef.
 * Sources : les deux maximes de Delphes sont rapportées par Platon
 * (Protagoras, 343b) et Pausanias (X, 24, 1) ; « Les belles choses sont
 * difficiles » est un proverbe cité par Platon (République IV, 435c ;
 * Hippias majeur, 304e) ; « Toujours exceller » est le conseil de Pélée à
 * Achille et d'Hippoloque à Glaucos dans l'Iliade (VI, 208 ; XI, 784).
 */
const GNOTHI: Inscription = { greek: 'ΓΝΩΘΙ ΣΕΑΥΤΟΝ', french: 'Connais-toi toi-même', source: 'Maxime de Delphes · Platon, Protagoras, 343b' }
const MEDEN: Inscription = { greek: 'ΜΗΔΕΝ ΑΓΑΝ', french: 'Rien de trop', source: 'Maxime de Delphes · Platon, Protagoras, 343b' }
const KHALEPA: Inscription = { greek: 'ΧΑΛΕΠΑ ΤΑ ΚΑΛΑ', french: 'Les belles choses sont difficiles', source: 'Proverbe cité par Platon, République, IV, 435c' }
const AIEN: Inscription = { greek: 'ΑΙΕΝ ΑΡΙΣΤΕΥΕΙΝ', french: 'Toujours exceller', source: 'Homère, Iliade, VI, 208' }

interface Stop {
  eyebrow: string
  title: string
  body: string
  /** Ligne personnalisée (données de Tom). */
  personal?: ReactNode
  inscription?: Inscription
  quoteId?: string
}

export function Intro() {
  const apply = useStore((s) => s.apply)
  const data = useStore((s) => s.data)
  const d = useDerived()
  const scroller = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const railFill = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<number | null>(() => (rig.progress > 0.01 && !reducedMotion() ? null : 0))
  const [leaving, setLeaving] = useState(false)

  // Contenu de chaque station (personnalisé avec les données actuelles).
  const stops = useMemo<Stop[]>(() => {
    const weight = currentWeight(data.weights, data.profile.startWeightKg)
    const stage = currentStage(data)
    return [
      {
        eyebrow: 'Le temple d’Arétè',
        title: 'Entre',
        body: 'Arétè, chez les Grecs, c’est l’excellence : celle qu’on atteint en répétant l’effort. Ce temple est le tien.',
        quoteId: 'he-289',
      },
      {
        eyebrow: 'Les portes',
        title: 'Avance, elles s’ouvrent',
        body: 'Rien ne s’ouvre en restant devant. Trois séances par semaine, et le temple entier s’éclaire.',
        inscription: GNOTHI,
      },
      {
        eyebrow: 'La nef · Aujourd’hui',
        title: 'Ce qu’il faut faire, en un regard',
        body: 'La séance du jour, ta semaine, la phrase du jour. Chaque saisie prend moins de trente secondes.',
        inscription: MEDEN,
      },
      {
        eyebrow: 'L’aire des fers · Séances',
        title: 'A, puis B, puis A',
        body: 'Un cycle de 12 semaines, des décharges en semaines 8 et 12. Les charges te sont proposées, tes records gravés.',
        personal: d.plan.started ? `Tu es en semaine ${d.plan.week} sur 12 · ${d.plan.plan.phase}` : undefined,
      },
      {
        eyebrow: 'La statue et la balance · Corps',
        title: 'La balance penche avec toi',
        body: 'Ta moyenne de la semaine, la courbe vers ton objectif, et des conseils caloriques quand le poids stagne.',
        personal: <>Aujourd’hui <b className="num">{kg(weight)} kg</b> · objectif <b className="num">{kg(data.profile.goalWeightKg)} kg</b></>,
      },
      {
        eyebrow: 'La palestre · Équilibre',
        title: 'Cinq stèles, une verticale',
        body: 'Cinq étapes vers l’appui tendu renversé, avec chrono. La stèle qui brille est celle que tu travailles.',
        personal: <>Étape {stage} · {STAGES[stage - 1].name}</>,
      },
      {
        eyebrow: 'Le mur des frises · Régularité',
        title: 'Chaque semaine laisse sa trace',
        body: 'Une semaine complète grave une encoche d’or. Une semaine difficile ne casse rien : les trêves sont là pour ça.',
        inscription: KHALEPA,
        personal: d.reg.current > 0 ? `Série en cours : ${d.reg.current} semaine${d.reg.current > 1 ? 's' : ''}` : undefined,
      },
      {
        eyebrow: 'Le sanctuaire · Panthéon',
        title: 'Monte, rang après rang',
        body: 'Médailles, rangs mythologiques, Kléos. Monter est long, et c’est voulu : chaque rang aura un vrai sens.',
        inscription: AIEN,
        personal: <>Ton rang : <b>{d.rank.tier.rank.name}</b></>,
      },
    ]
  }, [data, d])

  // --- Défilement → caméra -------------------------------------------------
  useEffect(() => {
    const el = scroller.current
    const tr = track.current
    if (!el || !tr) return
    el.focus({ preventScroll: true })
    rig.moving = true
    const still = reducedMotion()
    let tween: gsap.core.Tween | null = null

    // Défilement → progression de la caméra (créé une fois la caméra au parvis).
    const attach = () => {
      tween = gsap.fromTo(rig, { progress: 0 }, {
        progress: LAST,
        ease: 'none',
        scrollTrigger: {
          trigger: tr,
          scroller: el,
          start: 'top top',
          end: 'bottom bottom',
          // L'inertie donne le côté « travelling » ; supprimée en mouvement réduit.
          scrub: still ? true : 1.1,
          snap: {
            // Station la plus proche de l'endroit où le défilement s'arrête
            // (sans extrapolation de vitesse : un geste ne saute pas de station).
            snapTo: (v: number) => Math.round(v * LAST) / LAST,
            inertia: false,
            duration: still ? 0.01 : { min: 0.35, max: 1.1 },
            delay: 0.12,
            ease: 'power2.inOut',
          },
        },
      })
    }

    // Visite relancée depuis l'application : la caméra recule d'abord jusqu'au
    // parvis en un seul travelling, puis le défilement prend la main.
    const start = rig.progress
    const back = start > 0.01 && !still
      ? gsap.to(rig, { progress: 0, duration: Math.min(3.4, 1.2 + start * 0.32), ease: 'power2.inOut', onComplete: attach })
      : null
    if (!back) {
      rig.progress = 0
      attach()
    }

    // Station affichée + jauge, déduites de la position de la caméra.
    let last: number | null = back ? null : 0
    const tick = () => {
      wake(300)
      const p = rig.progress
      const near = Math.round(p)
      const shown = back?.isActive() ? null : Math.abs(p - near) < SHOW_WITHIN ? near : null
      if (shown !== last) {
        if (shown !== null) {
          sound.tick()
          haptic.tap()
        }
        last = shown
        setActive(shown)
      }
      if (railFill.current) railFill.current.style.transform = `scaleY(${p / LAST})`
    }
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      back?.kill()
      tween?.scrollTrigger?.kill()
      tween?.kill()
      rig.moving = false
    }
  }, [])

  /** Fait défiler jusqu'à une station (boutons « suivant » et jauge). */
  const goTo = (i: number) => {
    const el = scroller.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    el.scrollTo({ top: (max * i) / LAST, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }

  /** Fin de la visite : l'application prend le relais (la caméra revient vers la nef). */
  const enter = () => {
    if (leaving) return
    setLeaving(true)
    haptic.done()
    sound.done()
    apply((x) => A.updateSettings(x, { introSeen: true }))
    useUI.getState().setTab('today')
    useUI.getState().setMode('app')
  }

  const stop = active === null ? null : stops[active]
  return (
    <motion.div className="intro" style={{ pointerEvents: leaving ? 'none' : undefined }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}>
      <div ref={scroller} className="intro-scroller" tabIndex={-1} aria-label="Visite du temple : faites défiler pour avancer">
        <div ref={track} className="intro-track" style={{ height: `${(LAST * SCREENS_PER_STATION + 1) * 100}svh` }} />
      </div>

      {/* Passer la visite */}
      <div className="intro-top">
        <button type="button" className="intro-skip" onClick={enter}>
          Passer la visite
        </button>
      </div>

      {/* Jauge des stations */}
      <nav className="intro-rail" aria-label="Stations du temple">
        <div className="intro-rail-line"><div ref={railFill} className="intro-rail-fill" /></div>
        {STATIONS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`intro-rail-dot ${active === i ? 'on' : ''}`}
            style={{ top: `${(i / LAST) * 100}%` }}
            onClick={() => goTo(i)}
            aria-label={s.name}
            aria-current={active === i ? 'step' : undefined}
          />
        ))}
      </nav>

      {/* Carte de la station */}
      <div className="intro-cards">
        <AnimatePresence mode="wait">
          {stop && active !== null && (
            <motion.article
              key={active}
              className="intro-card panel"
              initial={{ opacity: 0, y: 26, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)', transition: { duration: 0.22 } }}
              aria-live="polite"
            >
              <div className="intro-card-head">
                <span className="eyebrow">{stop.eyebrow}</span>
                <span className="tiny muted num">{String(active + 1).padStart(2, '0')} / {String(LAST + 1).padStart(2, '0')}</span>
              </div>
              <h2 className="intro-card-title">{stop.title}</h2>
              <p className="intro-card-body">{stop.body}</p>
              {stop.personal && <p className="intro-card-personal">{stop.personal}</p>}
              {stop.inscription && (
                <figure className="intro-inscription">
                  <div className="intro-greek" lang="grc">{stop.inscription.greek}</div>
                  <figcaption>
                    <span className="intro-french">« {stop.inscription.french} »</span>
                    <span className="tiny muted">{stop.inscription.source}</span>
                  </figcaption>
                </figure>
              )}
              {stop.quoteId && QUOTES_BY_ID[stop.quoteId] && (
                <div style={{ marginTop: 14 }}>
                  <QuoteBlock quote={QUOTES_BY_ID[stop.quoteId]} size="sm" />
                </div>
              )}
              <div className="intro-card-actions">
                {active < LAST ? (
                  <>
                    <span className="intro-hint" aria-hidden>
                      <Icon name="chevronDown" size={16} />
                      {active === 0 ? 'Fais défiler pour entrer' : 'Continue de défiler'}
                    </span>
                    <Button variant="quiet" onClick={() => goTo(active + 1)}>Suivant</Button>
                  </>
                ) : (
                  <Button variant="primary" size="lg" block onClick={enter}>Entrer dans l’application</Button>
                )}
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
