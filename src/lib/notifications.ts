/**
 * Rappels : notifications du navigateur + export vers le calendrier du téléphone.
 *
 * Limite honnête du web : une page ne peut pas programmer une notification
 * pour plus tard quand elle est fermée (il faudrait un serveur d'envoi).
 * Donc :
 * 1. tant que l'app est ouverte ou en arrière-plan, les rappels partent
 *    à l'heure choisie (vérification chaque minute) ;
 * 2. pour des rappels 100 % fiables, l'app exporte les séances et rappels
 *    dans un fichier calendrier (.ics) : le calendrier du téléphone
 *    sonnera même si l'app est fermée.
 */
import { addDays, today, weekday } from '../core/dates'
import type { AppData, PlannedSession, Reminder } from '../core/types'

export const REMINDER_LABEL: Record<Reminder['id'], { title: string; body: string }> = {
  workout: { title: 'Séance du jour', body: 'Ton match t’attend. Quelques PR de plus aujourd’hui.' },
  weight: { title: 'Pesée', body: 'À jeun, après les toilettes : 10 secondes.' },
  handstand: { title: 'Handstand', body: '10 à 15 minutes contre le mur.' },
  shake: { title: 'Shake', body: 'Ton shake maison : protéines et calories du jour.' },
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported'
  if (Notification.permission !== 'default') return Notification.permission
  return Notification.requestPermission()
}

/** Affiche une notification tout de suite (via le service worker si possible). */
export async function notifyNow(title: string, body: string) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  const options: NotificationOptions = { body, icon: `${import.meta.env.BASE_URL}icons/icon-192.png`, badge: `${import.meta.env.BASE_URL}icons/badge-96.png`, tag: title }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) return reg.showNotification(title, options)
  } catch {
    /* on retombe sur l'API simple */
  }
  new Notification(title, options)
}

/** Faut-il envoyer ce rappel à cette minute ? (le rappel « séance » seulement un jour de séance) */
export function dueReminders(data: AppData, now: Date): Reminder[] {
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const date = today(now)
  const wd = weekday(date)
  const workoutToday = Object.values(data.schedules).some((s) => s.planned.some((p) => p.date === date))
  return data.settings.reminders.filter((r) => {
    if (!r.enabled || r.time !== hhmm || !r.days.includes(wd)) return false
    if (r.id === 'workout') return workoutToday && !data.workouts.some((w) => w.date === date)
    if (r.id === 'weight') return !data.weights.some((w) => w.date === date)
    if (r.id === 'handstand') return !data.handstand.some((h) => h.date === date)
    return true
  })
}

/** Lance la vérification minute par minute. Renvoie la fonction d'arrêt. */
export function startReminderLoop(getData: () => AppData): () => void {
  let last = ''
  const tick = () => {
    const now = new Date()
    const key = now.toISOString().slice(0, 16)
    if (key === last) return
    last = key
    for (const r of dueReminders(getData(), now)) {
      const l = REMINDER_LABEL[r.id]
      void notifyNow(l.title, l.body)
    }
  }
  const id = setInterval(tick, 20_000)
  return () => clearInterval(id)
}

// ---------------------------------------------------------------------------
// Export calendrier (.ics)
// ---------------------------------------------------------------------------

const SLOT_HOUR: Record<PlannedSession['slot'], number> = { matin: 9, aprem: 14, soir: 18 }

function icsDate(date: string, hour: number, minute = 0): string {
  return `${date.replaceAll('-', '')}T${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}00`
}

function escapeICS(s: string) {
  return s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')
}

/**
 * Fichier calendrier : les séances planifiées des 2 prochaines semaines
 * (avec une alarme 1 h avant) + les rappels activés sur 4 semaines.
 */
export function buildICS(data: AppData, now: Date = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Arete//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Arétè']
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const start = today(now)
  const event = (uid: string, date: string, h: number, m: number, minutes: number, title: string, desc: string, alarmMin: number) => {
    const end = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), h, m + minutes)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}@arete`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(date, h, m)}`,
      `DTEND:${icsDate(today(end), end.getHours(), end.getMinutes())}`,
      `SUMMARY:${escapeICS(title)}`,
      `DESCRIPTION:${escapeICS(desc)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeICS(title)}`,
      `TRIGGER:-PT${alarmMin}M`,
      'END:VALARM',
      'END:VEVENT',
    )
  }

  const planned = Object.values(data.schedules).flatMap((s) => s.planned).filter((p) => p.date >= start && p.date <= addDays(start, 14))
  for (const p of planned) event(`seance-${p.date}`, p.date, SLOT_HOUR[p.slot], 0, 75, '🏛 Séance Arétè', 'Ouvre Arétè pour lancer ta séance.', 60)

  for (const r of data.settings.reminders.filter((x) => x.enabled && x.id !== 'workout')) {
    const [h, m] = r.time.split(':').map(Number)
    for (let i = 0; i < 28; i++) {
      const date = addDays(start, i)
      if (r.days.includes(weekday(date))) event(`${r.id}-${date}`, date, h, m, 10, REMINDER_LABEL[r.id].title, REMINDER_LABEL[r.id].body, 0)
    }
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

/** Télécharge un fichier texte. */
export function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
