import type { Slot } from '../api/types'
import { SLOT_LABELS } from './labels'

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
})

const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })

/** `2026-12-15` → `15/12/2026`, sans passer par Date (pas de décalage de fuseau). */
export const formatDate = (isoDate: string) => isoDate.split('-').reverse().join('/')

/** `2026-12-15` + `MORNING` → `15/12/2026 matin`. */
export const formatSchedule = (isoDate: string, slot: Slot) => `${formatDate(isoDate)} ${SLOT_LABELS[slot]}`

/** Instant ISO-8601 UTC → date et heure de Paris. */
export const formatDateTime = (instant: string) => dateTime.format(new Date(instant))

/** Instant ISO-8601 UTC → `14 h 05`, heure de Paris. */
export const formatTime = (instant: string) => time.format(new Date(instant)).replace(':', ' h ')

/** `après-midi` → `Après-midi`. */
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** `81234567600017` → `812 345 676 00017` (SIREN par groupes de trois, puis NIC). */
export const formatSiret = (siret: string) => siret.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, '$1 $2 $3 $4')

/** `0612345678` → `06 12 34 56 78`. */
export const formatPhone = (phone: string) => phone.replace(/(\d{2})(?=\d)/g, '$1 ')

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

/**
 * Centimes (entier de l'API) → euros au format français (`209335` → « 2 093,35 € »). Affichage seulement :
 * la virgule se place dans la chaîne des chiffres (Intl lit une chaîne décimale exacte), sans division ni arrondi.
 */
export function formatCents(cents: number): string {
  const digits = String(Math.abs(cents)).padStart(3, '0')
  return euros.format(`${cents < 0 ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}` as `${number}`)
}

// Spec 010 : indicateurs et semaines. Formatage seulement : taux et dates viennent de l'API.

const percent = new Intl.NumberFormat('fr-FR', { style: 'percent' })

/** Taux reçu (`0.75`) → « 75 % » ; `null` (rien de décidé) → « — ». */
export const formatPercent = (rate: number | null) => (rate === null ? '—' : percent.format(rate))

// Une date `YYYY-MM-DD` lue à minuit UTC et écrite en UTC : aucun décalage de fuseau.
const utc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`)
const dayMonth = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const longDay = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const shortDay = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
/** « 1 février » → « 1er février » (typographie française). */
const firstOfMonth = (text: string) => text.replace(/(^|\s)1(?=\s)/, '$11er')

/** `2026-12-07` → « lundi 7 décembre » (nom accessible d'une cellule du planning). */
export const formatDay = (isoDate: string) => firstOfMonth(longDay.format(utc(isoDate)))

/** `2026-12-07` → « Lun. 7 déc. » (en-tête de colonne). */
export const formatDayShort = (isoDate: string) => capitalize(shortDay.format(utc(isoDate)))

/** Semaine reçue de l'API (`weekStart`, dernier jour) → « du 7 au 13 décembre 2026 » ; mois et année écrits une fois s'ils sont communs. */
export function formatWeek(from: string, to: string): string {
  const end = `${firstOfMonth(dayMonth.format(utc(to)))} ${to.slice(0, 4)}`
  if (from.slice(0, 4) !== to.slice(0, 4)) return `du ${firstOfMonth(dayMonth.format(utc(from)))} ${from.slice(0, 4)} au ${end}`
  if (from.slice(0, 7) !== to.slice(0, 7)) return `du ${firstOfMonth(dayMonth.format(utc(from)))} au ${end}`
  return `du ${firstOfMonth(`${String(utc(from).getUTCDate())} `).trim()} au ${end}`
}
