// « Aujourd'hui » du navigateur, partagé par les features (planification 002, pièces et rendez-vous 006).

const pad = (n: number) => String(n).padStart(2, '0')

/** Date locale `YYYY-MM-DD`. */
export const isoDate = (date: Date) => `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** Date du jour du navigateur (l'API compte en Europe/Paris : elle tranche autour de minuit). */
export const localToday = () => isoDate(new Date())

/** Même jour l'année suivante ; le 29 février donne le 28, comme l'API (contrat §1 : « aujourd'hui + 1 an »). */
export function oneYearAfter(iso: string): string {
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number)
  const next = new Date(year + 1, month - 1, day)
  return isoDate(next.getMonth() === month - 1 ? next : new Date(year + 1, month, 0))
}
