// Subresource Integrity (SRI) de dist/index.html, après `vite build`.
//   node scripts/sri.mjs [dist]          pose integrity="sha384-…" et crossorigin sur chaque <script src>
//                                        et <link rel="stylesheet|modulepreload">
//   node scripts/sri.mjs --check [dist]  recalcule les empreintes ; code 1 sur une balise sans integrity,
//                                        sans crossorigin, avec une empreinte fausse, ou une ressource hors de dist
// Le nonce CSP (sub_filter de nginx) ne touche que index.html : les empreintes des fichiers servis restent justes.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, normalize, sep } from 'node:path'

const args = process.argv.slice(2)
const check = args.includes('--check')
const dist = args.find((a) => !a.startsWith('--')) ?? 'dist'
const indexPath = join(dist, 'index.html')
const html = readFileSync(indexPath, 'utf8')

const TAG = /<(script|link)\b[^>]*>/g
const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]
const hasAttr = (tag, name) => new RegExp(`\\s${name}(=|\\s|>)`).test(tag)

/** La ressource soumise à SRI désignée par la balise, ou undefined. */
function resource(tag, kind) {
  if (kind === 'script') return attr(tag, 'src')
  const rel = attr(tag, 'rel')
  return rel === 'stylesheet' || rel === 'modulepreload' ? attr(tag, 'href') : undefined
}

function digest(url) {
  const file = normalize(join(dist, url))
  if (!url.startsWith('/') || url.startsWith('//') || !file.startsWith(normalize(dist) + sep)) {
    throw new Error(`ressource hors de ${dist} : ${url}`)
  }
  return `sha384-${createHash('sha384').update(readFileSync(file)).digest('base64')}`
}

const errors = []
let count = 0
const output = html.replace(TAG, (tag, kind) => {
  const url = resource(tag, kind)
  if (url === undefined) return tag
  count++
  let expected
  try {
    expected = digest(url)
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error))
    return tag
  }
  if (check) {
    const integrity = attr(tag, 'integrity')
    if (!integrity) errors.push(`sans integrity : ${tag}`)
    else if (integrity !== expected) errors.push(`empreinte fausse pour ${url} : ${integrity} ≠ ${expected}`)
    if (!hasAttr(tag, 'crossorigin')) errors.push(`sans crossorigin : ${tag}`)
    return tag
  }
  let tagged = tag.replace(/\sintegrity="[^"]*"/, '')
  if (!hasAttr(tagged, 'crossorigin')) tagged = tagged.replace(/^<(script|link)/, '<$1 crossorigin')
  return tagged.replace(/^<(script|link)/, `<$1 integrity="${expected}"`)
})

if (count === 0) errors.push(`aucune balise <script src> ni <link rel=stylesheet|modulepreload> dans ${indexPath}`)
if (errors.length > 0) {
  for (const e of errors) console.error(`sri : ${e}`)
  console.error(`sri : ROUGE — ${errors.length} erreur(s)`)
  process.exit(1)
}
if (!check) writeFileSync(indexPath, output)
console.log(`sri : ${check ? 'VERT — empreintes vérifiées' : 'empreintes posées'} sur ${count} ressource(s) de ${indexPath}`)
