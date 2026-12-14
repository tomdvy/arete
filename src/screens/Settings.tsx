/**
 * Réglages : profil, programme, rappels, son, qualité 3D, sauvegarde.
 * + Bilan du dimanche.
 */
import { useRef, useState } from 'react'
import * as A from '../core/actions'
import { backupFileName, exportBackup, ImportError, parseBackup } from '../core/backup'
import { DAY_SHORT, weekStart } from '../core/dates'
import { SLOT_LABEL, SLOTS } from '../core/planner'
import { sundayReview } from '../core/summary'
import type { Quality, Reminder, Slot } from '../core/types'
import { ALL_QUOTES, ANCIENT } from '../data/quotes'
import { startAmbience, stopAmbience } from '../lib/feedback'
import { buildICS, downloadText, notificationsSupported, REMINDER_LABEL, requestPermission } from '../lib/notifications'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'
import { Icon } from '../ui/Icon'
import { Button, QuoteBlock, Segmented, Sheet, Stepper, Switch } from '../ui/kit'

export function SettingsSheet() {
  const sheet = useUI((s) => s.sheet)
  const { closeSheet, toast, setMode } = useUI()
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
    <Sheet open={sheet?.id === 'settings'} onClose={closeSheet} title="Réglages">
      {/* Programme */}
      <section className="settings-group">
        <h4 className="eyebrow">Programme</h4>
        <div className="field">
          <label htmlFor="start">Début de la semaine 1 (un lundi)</label>
          <input id="start" type="date" className="input" value={p.programStart}
            onChange={(e) => e.target.value && apply((x) => A.updateProfile(x, { programStart: weekStart(e.target.value) }))} />
          <span className="tiny muted">Choisis le lundi où tu reprends vraiment (après les fêtes, par exemple).</span>
        </div>
        <div className="field">
          <span className="label">Jours de séance habituels</span>
          <div className="row" style={{ gap: 5 }}>
            {DAY_SHORT.map((dn, i) => {
              const on = p.defaultDays.includes(i)
              return (
                <button key={dn} className={`day-pill ${on ? 'on' : ''}`} aria-pressed={on}
                  onClick={() => apply((x) => A.updateProfile(x, { defaultDays: on ? x.profile.defaultDays.filter((d) => d !== i) : [...x.profile.defaultDays, i].sort() }))}>
                  {dn.slice(0, 2)}
                </button>
              )
            })}
          </div>
        </div>
        <div className="field">
          <span className="label">Créneau préféré</span>
          <Segmented id="slot" value={p.preferredSlot} onChange={(v: Slot) => apply((x) => A.updateProfile(x, { preferredSlot: v }))}
            options={SLOTS.map((s) => ({ value: s, label: SLOT_LABEL[s] }))} />
        </div>
      </section>

      {/* Objectifs */}
      <section className="settings-group">
        <h4 className="eyebrow">Objectifs</h4>
        <div className="grid-2">
          <div className="field"><span className="label">Poids de départ</span>
            <Stepper compact label="Poids de départ" value={p.startWeightKg} step={0.5} decimals={1} unit="kg" min={30} max={150} onChange={(v) => apply((x) => A.updateProfile(x, { startWeightKg: v }))} /></div>
          <div className="field"><span className="label">Objectif</span>
            <Stepper compact label="Objectif" value={p.goalWeightKg} step={0.5} decimals={1} unit="kg" min={30} max={150} onChange={(v) => apply((x) => A.updateProfile(x, { goalWeightKg: v }))} /></div>
          <div className="field"><span className="label">Calories / jour</span>
            <Stepper compact label="Calories" value={data.calories.at(-1)?.kcal ?? p.kcalTarget} step={50} unit="kcal" min={1500} max={6000}
              onChange={(v) => apply((x) => A.changeCalories(x, v, 'Réglage manuel', new Date().toISOString().slice(0, 10)))} /></div>
          <div className="field"><span className="label">Protéines / jour</span>
            <Stepper compact label="Protéines" value={p.proteinTarget} step={5} unit="g" min={40} max={300} onChange={(v) => apply((x) => A.updateProfile(x, { proteinTarget: v }))} /></div>
        </div>
      </section>

      {/* Rappels */}
      <section className="settings-group">
        <h4 className="eyebrow">Rappels</h4>
        <p className="tiny muted">
          Les notifications partent tant que l’app est ouverte ou en arrière-plan. Pour des rappels qui sonnent même app fermée, ajoute-les à ton calendrier.
        </p>
        {st.reminders.map((r) => (
          <div key={r.id} className="reminder">
            <div className="row between">
              <div>
                <div style={{ fontWeight: 650 }}>{REMINDER_LABEL[r.id].title}</div>
                <div className="tiny muted">{r.id === 'workout' ? 'Uniquement les jours de séance' : r.days.map((d) => DAY_SHORT[d]).join(' · ')}</div>
              </div>
              <div className="row">
                <input type="time" className="input" style={{ minHeight: 40, width: 104 }} value={r.time} onChange={(e) => setReminder(r.id, { time: e.target.value })} aria-label={`Heure : ${REMINDER_LABEL[r.id].title}`} />
                <Switch on={r.enabled} label={REMINDER_LABEL[r.id].title} onChange={async (v) => {
                  if (v) {
                    const perm = await requestPermission()
                    if (perm !== 'granted') toast(perm === 'unsupported' ? 'Installe l’app sur l’écran d’accueil pour les notifications' : 'Notifications refusées par le navigateur', 'bell')
                  }
                  setReminder(r.id, { enabled: v })
                }} />
              </div>
            </div>
          </div>
        ))}
        <Button variant="outline" icon="calendar" onClick={() => {
          downloadText('arete-rappels.ics', buildICS(data), 'text/calendar')
          toast('Ouvre le fichier pour l’ajouter à ton calendrier', 'calendar')
        }}>Ajouter à mon calendrier (.ics)</Button>
        {!notificationsSupported() && <p className="tiny muted">Sur iPhone : installe d’abord l’app sur l’écran d’accueil (Partager → Sur l’écran d’accueil).</p>}
      </section>

      {/* Expérience */}
      <section className="settings-group">
        <h4 className="eyebrow">Expérience</h4>
        <div className="row between">
          <div><div style={{ fontWeight: 600 }}>Son</div><div className="tiny muted">Ambiance du temple et validations</div></div>
          <Switch on={st.sound} label="Son" onChange={(v) => { apply((x) => A.updateSettings(x, { sound: v })); if (v) setTimeout(startAmbience, 50); else stopAmbience() }} />
        </div>
        <div className="row between">
          <div><div style={{ fontWeight: 600 }}>Vibrations</div><div className="tiny muted">Android uniquement</div></div>
          <Switch on={st.haptics} label="Vibrations" onChange={(v) => apply((x) => A.updateSettings(x, { haptics: v }))} />
        </div>
        <div className="field">
          <span className="label">Qualité 3D</span>
          <Segmented id="quality" value={st.quality} onChange={(v: Quality) => apply((x) => A.updateSettings(x, { quality: v }))}
            options={[{ value: 'auto', label: 'Auto' }, { value: 'low', label: 'Éco' }, { value: 'medium', label: 'Moyenne' }, { value: 'high', label: 'Max' }]} />
        </div>
        <Button variant="ghost" icon="eye" onClick={() => { closeSheet(); setMode('intro') }}>Revoir la visite du temple</Button>
      </section>

      {/* Données */}
      <section className="settings-group">
        <h4 className="eyebrow">Sauvegarde</h4>
        <p className="tiny muted">Tes données restent sur ce téléphone. Exporte-les régulièrement (une fois par mois) pour ne jamais rien perdre.</p>
        <div className="grid-2">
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
            closeSheet()
          } catch (err) {
            toast(err instanceof ImportError ? err.message : 'Import impossible', 'info')
          }
        }} />
        {confirmReset ? (
          <div className="row">
            <Button variant="danger" className="grow" onClick={() => { reset(); setConfirmReset(false); closeSheet(); toast('Données effacées', 'trash') }}>Tout effacer, vraiment</Button>
            <Button variant="quiet" onClick={() => setConfirmReset(false)}>Annuler</Button>
          </div>
        ) : (
          <Button variant="quiet" icon="trash" onClick={() => setConfirmReset(true)}>Effacer toutes les données</Button>
        )}
      </section>

      {/* À propos */}
      <section className="settings-group">
        <h4 className="eyebrow">À propos</h4>
        <p className="tiny muted">
          {ANCIENT.length} citations antiques, toutes sourcées (œuvre et passage), en traductions fidèles adaptées du grec et du latin. Les phrases signées « Arétè » ont été écrites pour toi.
          Cette app ne remplace pas un avis médical.
        </p>
      </section>
    </Sheet>
  )
}

export function ReviewSheet() {
  const sheet = useUI((s) => s.sheet)
  const closeSheet = useUI((s) => s.closeSheet)
  const data = useStore((s) => s.data)
  const open = sheet?.id === 'review'
  // Une citation « bilan » différente chaque semaine.
  const pool = ALL_QUOTES.filter((q) => q.contexts.includes('sunday'))
  const quote = open ? pool[Math.floor(Date.parse(sheet.weekStart) / 604_800_000) % pool.length] : null
  const review = open ? sundayReview(data, sheet.weekStart) : null
  return (
    <Sheet open={open} onClose={closeSheet} title="Bilan de la semaine">
      {review && (
        <>
          <div style={{ textAlign: 'center' }}>
            <div className="eyebrow">{review.verdict === 'accomplie' ? 'Couronne de laurier' : review.verdict === 'presque' ? 'Tout près' : 'La suivante est neuve'}</div>
            <h2 className="engraved" style={{ fontSize: 26, marginTop: 8 }}>{review.title}</h2>
          </div>
          <ul className="review-list">
            {review.lines.map((l) => <li key={l}><Icon name="check" size={16} weight={2.2} style={{ color: 'var(--gold)' }} /> {l}</li>)}
          </ul>
          <div className="panel tight" style={{ boxShadow: 'none' }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Semaine prochaine</div>
            <p className="small">{review.nextWeek}</p>
          </div>
          {quote && <QuoteBlock quote={quote} size="sm" />}
        </>
      )}
    </Sheet>
  )
}
