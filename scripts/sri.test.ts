// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

// `node scripts/sri.mjs --check` sur un dist factice : la garde du build doit pouvoir échouer.
const script = join(import.meta.dirname, 'sri.mjs')
const sha384 = (content: string) => `sha384-${createHash('sha384').update(content).digest('base64')}`
const JS = 'console.log(1)'
const CSS = 'body{margin:0}'
let dist = ''

function fakeDist(head: string) {
  dist = mkdtempSync(join(tmpdir(), 'sri-'))
  mkdirSync(join(dist, 'assets'))
  writeFileSync(join(dist, 'assets', 'index.js'), JS)
  writeFileSync(join(dist, 'assets', 'index.css'), CSS)
  writeFileSync(join(dist, 'index.html'), `<!doctype html><html><head>${head}</head><body></body></html>`)
}

/** Code de sortie et messages de `sri.mjs --check`. */
function check() {
  try {
    execFileSync(process.execPath, [script, '--check', dist], { stdio: 'pipe' })
    return { status: 0, stderr: '' }
  } catch (error) {
    const { status, stderr } = error as { status: number; stderr: Buffer }
    return { status, stderr: stderr.toString() }
  }
}

afterEach(() => { rmSync(dist, { recursive: true, force: true }) })

describe('SRI — contrôle du build (scripts/sri.mjs --check)', () => {
  it('AC-82 — empreintes justes et crossorigin partout : vert', () => {
    fakeDist(`<script type="module" crossorigin integrity="${sha384(JS)}" src="/assets/index.js"></script><link rel="stylesheet" crossorigin integrity="${sha384(CSS)}" href="/assets/index.css">`)
    expect(check()).toEqual({ status: 0, stderr: '' })
  })

  it('AC-82 — une empreinte altérée fait échouer le contrôle', () => {
    fakeDist(`<script type="module" crossorigin integrity="${sha384('console.log(2)')}" src="/assets/index.js"></script><link rel="stylesheet" crossorigin integrity="${sha384(CSS)}" href="/assets/index.css">`)
    const result = check()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('empreinte fausse pour /assets/index.js')
  })

  it('AC-82 — une balise sans integrity fait échouer le contrôle', () => {
    fakeDist(`<script type="module" crossorigin integrity="${sha384(JS)}" src="/assets/index.js"></script><link rel="stylesheet" crossorigin href="/assets/index.css">`)
    const result = check()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('sans integrity')
  })

  it('AC-82 — une balise sans crossorigin fait échouer le contrôle', () => {
    fakeDist(`<script type="module" integrity="${sha384(JS)}" src="/assets/index.js"></script><link rel="stylesheet" crossorigin integrity="${sha384(CSS)}" href="/assets/index.css">`)
    expect(check().status).toBe(1)
  })
})
