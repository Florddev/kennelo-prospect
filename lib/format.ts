const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatDate(date: Date) {
  return dateFormat.format(date)
}

/** « 14:30 », ou rien pour une date sans heure (minuit) */
export function formatTime(date: Date) {
  if (date.getHours() === 0 && date.getMinutes() === 0) return ""
  return date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatDateTime(date: Date) {
  return dateTimeFormat.format(date)
}

/** « 2026-11-10 », en heure locale (sans décalage de fuseau) */
export function toDateInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Date du jour décalée de quelques jours */
export function daysFromNow(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date
}

export function isToday(date: Date) {
  return toDateInput(date) === toDateInput(new Date())
}

export function isOverdue(date: Date) {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  return date < startOfToday
}

/** Initiales pour les avatars : « Pension des Chênes » → « PC » */
export function initials(name: string) {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^\p{Lu}/u.test(w))
  return (words.length ? words : [name])
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
}

/** Échéance lisible : « Aujourd'hui », « Demain », « Dans 3 j », « Il y a 2 j » */
export function formatDue(date: Date) {
  const day = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((day(date) - day(new Date())) / 86_400_000)
  if (diff === 0) return "Aujourd'hui"
  if (diff === 1) return "Demain"
  if (diff === -1) return "Hier"
  if (diff > 1 && diff < 7) return `Dans ${diff} j`
  if (diff < -1 && diff > -30) return `Il y a ${-diff} j`
  return formatDate(date)
}

/** Minuscules sans accents : « chenes » retrouve « Chênes » */
export const normalizeText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
