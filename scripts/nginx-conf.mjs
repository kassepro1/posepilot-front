// nginx.conf de l'image, depuis le modèle du dépôt (après `vite build`, même environnement) :
//   node scripts/nginx-conf.mjs <modèle> <sortie>
// Remplace l'unique ${OIDC_ORIGIN} du modèle par l'origine de VITE_OIDC_AUTHORITY, la valeur figée dans le
// bundle : connect-src suit toujours l'autorité réelle. Code 1 si l'autorité manque, n'est pas une origine
// http(s) simple (schéma, hôte, port), ou si le modèle n'a pas exactement un ${OIDC_ORIGIN}.
import { readFileSync, writeFileSync } from 'node:fs'

const [template, out] = process.argv.slice(2)
const PLACEHOLDER = '${OIDC_ORIGIN}'

function fail(message) {
  console.error(`nginx-conf : ${message}`)
  process.exit(1)
}

if (!template || !out) fail('usage : node scripts/nginx-conf.mjs <modèle> <sortie>')
let origin = ''
try {
  origin = new URL(process.env.VITE_OIDC_AUTHORITY ?? '').origin
} catch {
  fail('VITE_OIDC_AUTHORITY absente ou invalide')
}
// Une origine simple seulement : rien qui puisse ajouter une source ou une directive à la CSP.
if (!/^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?$/.test(origin)) fail(`origine refusée pour connect-src : ${origin}`)

const conf = readFileSync(template, 'utf8')
if (conf.split(PLACEHOLDER).length !== 2) fail(`${template} doit contenir exactement un ${PLACEHOLDER}`)
writeFileSync(out, conf.replace(PLACEHOLDER, origin))
console.log(`nginx-conf : connect-src 'self' ${origin} → ${out}`)
