const dateTime = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
})

/** `2026-12-15` → `15/12/2026`, sans passer par Date (pas de décalage de fuseau). */
export const formatDate = (isoDate: string) => isoDate.split('-').reverse().join('/')

/** Instant ISO-8601 UTC → date et heure de Paris. */
export const formatDateTime = (instant: string) => dateTime.format(new Date(instant))

/** `0612345678` → `06 12 34 56 78`. */
export const formatPhone = (phone: string) => phone.replace(/(\d{2})(?=\d)/g, '$1 ')
