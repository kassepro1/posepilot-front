// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

// connect-src de la CSP générée depuis VITE_OIDC_AUTHORITY (la valeur figée dans le bundle), par son origine.
const root = join(import.meta.dirname, '..')
const script = join(root, 'scripts', 'nginx-conf.mjs')
const template = join(root, 'nginx.conf')
const dockerfile = readFileSync(join(root, 'Dockerfile'), 'utf8')
let dir = ''

function render(authority: string | undefined) {
  dir = mkdtempSync(join(tmpdir(), 'nginx-conf-'))
  const out = join(dir, 'nginx.conf')
  const env = { ...process.env }
  delete env.VITE_OIDC_AUTHORITY
  if (authority !== undefined) env.VITE_OIDC_AUTHORITY = authority
  try {
    execFileSync(process.execPath, [script, template, out], { stdio: 'pipe', env })
    return { status: 0, conf: readFileSync(out, 'utf8') }
  } catch (error) {
    return { status: (error as { status: number }).status, conf: '' }
  }
}
const connectSrc = (conf: string) => /add_header Content-Security-Policy "[^"]*connect-src ([^;"]+);/.exec(conf)?.[1]

afterEach(() => { rmSync(dir, { recursive: true, force: true }) })

describe('nginx — connect-src depuis VITE_OIDC_AUTHORITY', () => {
  it('AC-41 — valeur par défaut du Dockerfile (pile compose) : connect-src inchangé, \'self\' http://localhost:8081', () => {
    const authority = /^ARG VITE_OIDC_AUTHORITY=(\S+)$/m.exec(dockerfile)?.[1]
    expect(authority).toBe('http://localhost:8081/realms/posepilot')
    const { status, conf } = render(authority)
    expect(status).toBe(0)
    expect(connectSrc(conf)).toBe("'self' http://localhost:8081")
    expect(conf).not.toContain('${')
    // Le reste de la configuration n'est pas touché : seule la ligne de la CSP diffère du modèle.
    const differing = readFileSync(template, 'utf8').split('\n').filter((line, index) => line !== conf.split('\n')[index])
    expect(differing).toHaveLength(1)
    expect(differing[0]).toContain("connect-src 'self' ${OIDC_ORIGIN};")
  })

  it('AC-41 — une autre autorité : son origine exacte seulement (ni chemin, ni identifiants)', () => {
    expect(connectSrc(render('https://sso.example.com:8443/realms/posepilot').conf)).toBe("'self' https://sso.example.com:8443")
    expect(connectSrc(render('https://user:pw@sso.example.com/realms/x').conf)).toBe("'self' https://sso.example.com")
  })

  it('AC-41 — autorité absente, invalide ou qui injecterait une directive : la construction échoue', () => {
    for (const hostile of [undefined, '', 'not a url', 'javascript:alert(1)', 'data:text/html,x', "http://a.example; script-src 'unsafe-inline'", 'http://*.example.com', 'file:///etc/passwd']) {
      expect(render(hostile).status, String(hostile)).toBe(1)
    }
  })

  it('AC-41 — l’image construit nginx.conf avec ce script, depuis la même variable que le bundle', () => {
    expect(dockerfile).toMatch(/^RUN npm run build && node scripts\/nginx-conf\.mjs nginx\.conf \/tmp\/nginx\.conf$/m)
    expect(dockerfile).toMatch(/^COPY --from=build \/tmp\/nginx\.conf \/etc\/nginx\/nginx\.conf$/m)
    expect(dockerfile).not.toMatch(/^COPY nginx\.conf /m)
  })
})
