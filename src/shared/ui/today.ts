// « Aujourd'hui » du navigateur, partagé par les features (planification 002, pièces et rendez-vous 006).

const pad = (n: number) => String(n).padStart(2, '0')

/** Date locale `YYYY-MM-DD`. */
export const isoDate = (date: Date) => `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** Date du jour du navigateur (l'API compte en Europe/Paris : elle tranche autour de minuit). */
export const localToday = () => isoDate(new Date())
