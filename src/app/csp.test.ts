import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'
import nginx from '../../nginx.conf?raw'

// Garde de configuration ; la preuve d'exécution (curl sur l'image Docker) est dans le suivi 003.
describe('CSP', () => {
  it('AC-31 — style-src porte le nonce de la requête, injecté dans index.html par sub_filter ; jamais unsafe-inline', () => {
    const csp = /add_header Content-Security-Policy "([^"]+)"/.exec(nginx)?.[1] ?? ''
    expect(csp).toContain("style-src 'self' 'nonce-$request_id'")
    expect(csp).toContain("script-src 'self';")
    expect(nginx).not.toMatch(/unsafe-inline|unsafe-eval/)
    expect(nginx).toMatch(/sub_filter '__CSP_NONCE__' \$request_id;/)
    expect(nginx).toMatch(/sub_filter_once off;/)
    expect(html).toContain('<meta property="csp-nonce" content="__CSP_NONCE__" />')
  })
})
