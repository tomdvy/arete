/**
 * Réglages (⌘,) : programme, objectifs, rappels, expérience, sauvegarde.
 * + Bilan du dimanche (avec le total de PR gagnés et perdus).
 */
import { useRef, useState } from 'react'
import * as A from '../core/actions'
import { backupFileName, exportBackup, ImportError, parseBackup } from '../core/backup'
import { addDays, DAY_SHORT, today, weekStart } from '../core/dates'
import { eloState } from '../core/elo'
import { SLOT_LABEL, SLOTS } from '../core/planner'
import { sundayReview } from '../core/summary'
import { TIERS } from '../core/xp'
import type { MotionPref, Reminder, Slot } from '../core/types'
import { ALL_QUOTES, ANCIENT } from '../data/quotes'
import { buildICS, downloadText, notificationsSupported, REMINDER_LABEL, requestPermission } from '../lib/notifications'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Emblem } from '../ui/Emblem'
import { Icon } from '../ui/Icon'
import { Button, Delta, Modal, QuoteBlock, Segmented, Stepper, Switch } from '../ui/kit'

export function SettingsModal() {
  const modal = useUI((s) => s.modal)
  const { closeModal, toast } = useUI()
  const data = useStore((s) => s.data)
  const apply = useStore((s) => s.apply)
  const importData = useStore((s) => s.importData)
  const reset = useStore((s) => s.reset)
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const p = data.profile
  const st = data.settings

  const setReminder = (id: Reminder['id'], patch: Partial<Reminder>) =>
    apply((x) => A.updateSettings(x, { reminders: x.settings.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))

  return (
    <Modal open={modal?.id === 'settings'} onClose={closeModal} eyebrow="Application" title="Réglages" size="xl">
      <div className="settings">
        {/* Programme */}
        <section className="settings-group">
          <h4 className="eyebrow">Saison</h4>
          <div className="field">
            <label htmlFor="start" className="label">Début de la semaine 1 (un lundi)</label>
            <input id="start" type="date" className="input" value={p.programStart}
              onChange={(e) => e.target.value && apply((x) => A.updateProfile(x, { programStart: weekStart(e.target.value) }))} />
            <span className="tiny faint">Le lundi où tu reprends vraiment (après les fêtes, par exemple).</span>
          </div>
          <div className="field">
            <span className="label">Jours de match habituels</span>
            <div className="row" style={{ gap: 5 }}>
              {DAY_SHORT.map((dn, i) => {
                const on = p.defaultDays.includes(i)
                return (
                  <button key={dn} className={`day-pill ${on ? 'on' : ''}`} aria-pressed={on}
                    onClick={() => apply((x) => A.updateProfile(x, { defaultDays: on ? x.profile.defaultDays.filter((d) => d !== i) : [...x.profile.defaultDays, i].sort() }))}>
                    {dn}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="field">
            <span className="label">Créneau préféré</span>
            <Segmented label="Créneau préféré" value={p.preferredSlot} onChange={(v: Slot) => apply((x) => A.updateProfile(x, { preferredSlot: v }))}
              options={SLOTS.map((s) => ({ value: s, label: SLOT_LABEL[s] }))} />
          </div>
        </section>

        {/* Objectifs */}
        <section className="settings-group">
          <h4 className="eyebrow">Objectifs</h4>
          <div className="grid-2 tight">
            <div className="field"><span className="label">Poids de départ</span>
              <Stepper compact label="Poids de départ" value={p.startWeightKg} step={0.5} decimals={1} unit="kg" min={30} max={150} onChange={(v) => apply((x) => A.updateProfile(x, { startWeightKg: v }))} /></div>
            <div className="field"><span className="label">Objectif</span>
              <Stepper compact label="Objectif" value={p.goalWeightKg} step={0.5} decimals={1} unit="kg" min={30} max={150} onChange={(v) => apply((x) => A.updateProfile(x, { goalWeightKg: v }))} /></div>
            <div className="field"><span className="label">Calories / jour</span>
              <Stepper compact label="Calories" value={data.calories.at(-1)?.kcal ?? p.kcalTarget} step={50} unit="kcal" min={1500} max={6000}
                onChange={(v) => apply((x) => A.changeCalories(x, v, 'Réglage manuel', today()))} /></div>
            <div className="field"><span className="label">Protéines / jour</span>
              <Stepper compact label="Protéines" value={p.proteinTarget} step={5} unit="g" min={40} max={300} onChange={(v) => apply((x) => A.updateProfile(x, { proteinTarget: v }))} /></div>
          </div>
        </section>

        {/* Rappels */}
        <section className="settings-group">
          <h4 className="eyebrow">Rappels</h4>
          <p className="tiny faint">Les notifications partent tant que l’app est ouverte (même en arrière-plan, dans le Dock). Pour des rappels qui sonnent app fermée, ajoute-les à ton calendrier.</p>
          {st.reminders.map((r) => (
            <div key={r.id} className="row between reminder">
              <div>
                <div style={{ fontWeight: 600 }}>{REMINDER_LABEL[r.id].title}</div>
                <div className="tiny faint">{r.id === 'workout' ? 'Uniquement les jours de match' : r.days.map((d) => DAY_SHORT[d]).join(' · ')}</div>
              </div>
              <div className="row">
                <input type="time" className="input" style={{ width: 128 }} value={r.time} onChange={(e) => setReminder(r.id, { time: e.target.value })} aria-label={`Heure : ${REMINDER_LABEL[r.id].title}`} />
                <Switch on={r.enabled} label={REMINDER_LABEL[r.id].title} onChange={async (v) => {
                  if (v) {
                    const perm = await requestPermission()
                    if (perm !== 'granted') toast(perm === 'unsupported' ? 'Installe l’app (Dock) pour recevoir les notifications' : 'Notifications refusées : autorise-les dans les réglages du navigateur', 'bell')
                  }
                  setReminder(r.id, { enabled: v })
                }} />
              </div>
            </div>
          ))}
          <Button variant="outline" icon="calendar" onClick={() => {
            downloadText('arete-rappels.ics', buildICS(data), 'text/calendar')
            toast('Ouvre le fichier pour l’ajouter à Calendrier', 'calendar')
          }}>Ajouter à mon calendrier (.ics)</Button>
          {!notificationsSupported() && <p className="tiny faint">Ce navigateur ne gère pas les notifications web : utilise Safari, Chrome ou Edge à jour.</p>}
        </section>

        {/* Expérience */}
        <section className="settings-group">
          <h4 className="eyebrow">Expérience</h4>
          <div className="row between">
            <div><div style={{ fontWeight: 600 }}>Son</div><div className="tiny faint">Validations, repos, gains et pertes de PR</div></div>
            <Switch on={st.sound} label="Son" onChange={(v) => apply((x) => A.updateSettings(x, { sound: v }))} />
          </div>
          <div className="field">
            <span className="label">Animations</span>
            <Segmented label="Animations" value={st.motion} onChange={(v: MotionPref) => apply((x) => A.updateSettings(x, { motion: v }))}
              options={[{ value: 'auto', label: 'Comme le Mac' }, { value: 'full', label: 'Complètes' }, { value: 'reduced', label: 'Mouvement réduit' }]} />
            <span className="tiny faint">« Mouvement réduit » remplace les grandes animations (promotion, particules, tremblement) par de simples fondus.</span>
          </div>
        </section>

        {/* Données */}
        <section className="settings-group">
          <h4 className="eyebrow">Sauvegarde</h4>
          <p className="tiny faint">Tes données restent sur ce Mac, dans le navigateur. Exporte-les une fois par mois pour ne jamais rien perdre (et pour les passer sur ton téléphone plus tard).</p>
          <div className="row">
            <Button variant="outline" icon="download" onClick={() => { downloadText(backupFileName(), exportBackup(data), 'application/json'); toast('Sauvegarde téléchargée', 'download') }}>Exporter</Button>
            <Button variant="ghost" icon="upload" onClick={() => fileRef.current?.click()}>Importer</Button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              importData(parseBackup(await file.text()))
              toast('Sauvegarde importée', 'upload')
              closeModal()
            } catch (err) {
              toast(err instanceof ImportError ? err.message : 'Import impossible', 'info')
            }
          }} />
          {confirmReset ? (
            <div className="row">
              <Button variant="danger" onClick={() => { reset(); setConfirmReset(false); closeModal(); toast('Données effacées', 'trash') }}>Tout effacer, vraiment</Button>
              <Button variant="quiet" onClick={() => setConfirmReset(false)}>Annuler</Button>
            </div>
          ) : (
            <Button variant="quiet" icon="trash" onClick={() => setConfirmReset(true)}>Effacer toutes les données</Button>
          )}
        </section>

        <section className="settings-group">
          <h4 className="eyebrow">À propos</h4>
          <p className="tiny faint">
            {ANCIENT.length} citations authentiques, toutes sourcées (auteur, œuvre et passage). Les phrases signées « Arétè » sont des phrases originales, écrites pour l’app et attribuées à personne.
            Les rangs, emblèmes et noms sont originaux. Cette app ne remplace pas un avis médical.
          </p>
        </section>
      </div>
    </Modal>
  )
}

/** Bilan du dimanche : séances, handstand, poids, records, PR gagnés et perdus. */
export function ReviewModal() {
  const modal = useUI((s) => s.modal)
  const closeModal = useUI((s) => s.closeModal)
  const data = useStore((s) => s.data)
  const open = modal?.id === 'review'
  // Une citation « bilan » différente chaque semaine.
  const pool = ALL_QUOTES.filter((q) => q.contexts.includes('sunday'))
  const quote = open ? pool[Math.floor(Date.parse(modal.weekStart) / 604_800_000) % pool.length] : null
  const review = open ? sundayReview(data, modal.weekStart) : null

  // PR de la semaine : on rejoue le classement jusqu'au dimanche.
  let pr = { gained: 0, lost: 0 }
  let tierIndex = 0
  if (open) {
    const sunday = addDays(modal.weekStart, 6)
    const end = sunday < today() ? sunday : today()
    const st = eloState(data, end)
    tierIndex = st.current.tierIndex
    pr = st.steps.filter((s) => s.date >= modal.weekStart && s.date <= sunday).reduce((t, s) => {
      const v = s.after.elo - s.before.elo
      if (v > 0) t.gained += v
      else t.lost -= v
      return t
    }, { gained: 0, lost: 0 })
  }

  return (
    <Modal open={open} onClose={closeModal} eyebrow="Bilan de la semaine" title={review?.title ?? ''} size="md">
      {review && (
        <div className="col" style={{ gap: 16 }}>
          <div className="review-head">
            <Emblem tier={TIERS[tierIndex]} size={72} />
            <div className="grow">
              <div className="eyebrow">{review.verdict === 'accomplie' ? 'Victoire de semaine' : review.verdict === 'presque' ? 'Tout près' : 'La suivante est neuve'}</div>
              <div className="row" style={{ gap: 10, marginTop: 6 }}>
                <Delta value={pr.gained} size="lg" />
                {pr.lost > 0 && <Delta value={-pr.lost} size="lg" />}
              </div>
              <div className="tiny faint" style={{ marginTop: 4 }}>Bilan net : {pr.gained - pr.lost >= 0 ? '+' : '−'}{Math.abs(pr.gained - pr.lost)} PR</div>
            </div>
          </div>
          <ul className="review-list">
            {review.lines.map((l) => <li key={l}><Icon name="check" size={15} weight={2.4} /> {l}</li>)}
          </ul>
          <div className="sub-card">
            <div className="eyebrow" style={{ marginBottom: 6 }}>Semaine prochaine</div>
            <p className="small">{review.nextWeek}</p>
          </div>
          {quote && <QuoteBlock quote={quote} size="sm" />}
        </div>
      )}
    </Modal>
  )
}
