import { describe, expect, it, vi } from 'vitest'
import html from '../../index.html?raw'
import nginx from '../../nginx.conf?raw'
import dockerfile from '../../Dockerfile?raw'
import pkg from '../../package.json'
import ci from '../../.github/workflows/ci.yml?raw'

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

  it('AC-41 — connect-src vaut exactement \'self\' + l’origine de Keycloak ; form-action \'self\' ; pas de frame-src ; aucun unsafe-*', async () => {
    const csp = /add_header Content-Security-Policy "([^"]+)"/.exec(nginx)?.[1] ?? ''
    const directives = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map(([name = '', ...values]) => [name, values.join(' ')]))
    const { oidcSettings } = await vi.importActual<typeof import('../shared/auth/oidc')>('../shared/auth/oidc')
    const keycloak = new URL(oidcSettings.authority).origin

    expect(keycloak).toBe('http://localhost:8081')
    // nginx.conf est un modèle : l'origine de VITE_OIDC_AUTHORITY y est écrite à la construction de l'image ;
    // rendu avec la valeur par défaut, connect-src vaut `'self' ${keycloak}` (scripts/nginx-conf.test.ts).
    expect(directives['connect-src']).toBe("'self' ${OIDC_ORIGIN}")
    expect(directives['form-action']).toBe("'self'")
    expect(directives['frame-ancestors']).toBe("'none'")
    expect(directives).not.toHaveProperty('frame-src')
    expect(directives).not.toHaveProperty('child-src')
    expect(csp).not.toContain('*')
    expect(nginx).not.toMatch(/unsafe-inline|unsafe-eval/)
    expect((nginx.match(/Content-Security-Policy/g) ?? []).length).toBe(1)
  })
})

describe('nginx — en-têtes de sécurité (OWASP A05)', () => {
  it('AC-41 — clickjacking, nosniff, référent, permissions, version masquée, processus non-root ; en-têtes au seul niveau du serveur', () => {
    const start = nginx.indexOf('server {')
    const server = nginx.slice(start, nginx.indexOf('\n    location ', start))
    for (const header of [
      'add_header X-Content-Type-Options "nosniff" always;',
      'add_header Referrer-Policy "strict-origin-when-cross-origin" always;',
      'add_header X-Frame-Options "DENY" always;',
      'add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;',
    ]) expect(server).toContain(header)
    // Une location avec add_header perdrait tous les en-têtes du serveur (leçon L10) : aucune n'en a.
    expect(nginx.slice(nginx.indexOf('\n    location ', start))).not.toContain('add_header')
    expect(nginx).toMatch(/^\s*server_tokens off;/m)
    expect(dockerfile).toMatch(/^USER nginx$/m)
  })
})

describe('nginx — limitation de débit (contrat §6.7)', () => {
  it('AC-81 — deux zones par IP choisies par méthode, 429 au format du contrat avec Retry-After, sans add_header qui écraserait la CSP', () => {
    expect(nginx).toMatch(/map \$request_method \$api_read_key \{\s*GET\s+\$binary_remote_addr;\s*HEAD\s+\$binary_remote_addr;\s*default "";\s*\}/)
    expect(nginx).toMatch(/map \$request_method \$api_write_key \{\s*POST\s+\$binary_remote_addr;\s*PUT\s+\$binary_remote_addr;\s*PATCH\s+\$binary_remote_addr;\s*DELETE\s+\$binary_remote_addr;\s*default "";\s*\}/)
    expect(nginx).toContain('limit_req_zone $api_read_key zone=api_read:10m rate=20r/s;')
    expect(nginx).toContain('limit_req_zone $api_write_key zone=api_write:10m rate=5r/s;')
    expect(nginx).toContain('limit_req_status 429;')
    const api = /location \/api\/ \{([^}]+)\}/.exec(nginx)?.[1] ?? ''
    expect(api).toContain('limit_req zone=api_read burst=40 nodelay;')
    expect(api).toContain('limit_req zone=api_write burst=10 nodelay;')
    expect(api).toContain('error_page 429 = @rate_limited;')

    const rateLimited = /location @rate_limited \{([\s\S]+?)\n {4}\}/.exec(nginx)?.[1] ?? ''
    expect(rateLimited).not.toContain('add_header') // sinon les en-têtes du serveur (CSP…) ne sont plus hérités
    expect(rateLimited).toContain('default_type application/problem+json;')
    const body = /return 429 '([^']+)'/.exec(rateLimited)?.[1] ?? ''
    expect(JSON.parse(body.replace('$problem_instance', '/api/v1/interventions'))).toEqual({
      type: 'about:blank', title: 'Too Many Requests', status: 429, detail: expect.any(String) as string, instance: '/api/v1/interventions', code: 'RATE_LIMITED',
    })
    expect(nginx).toMatch(/map \$status \$retry_after \{\s*429\s+1;\s*default "";\s*\}/)
    expect(nginx).toContain('add_header Retry-After $retry_after always;')
  })
})

describe('CI — dépendances vulnérables (OWASP A06)', () => {
  it('A06 — npm audit --audit-level=high tourne à chaque push et chaque semaine, même sans commit', () => {
    expect(ci).toMatch(/^ {2}schedule:\n {4}- cron: '0 6 \* \* 1'$/m)
    const audit = /^ {2}audit:\n([\s\S]+?)\n\n/m.exec(ci)?.[1] ?? ''
    expect(audit).toContain("if: github.event_name == 'schedule'")
    expect(audit).toContain('- run: npm audit --audit-level=high')
    expect((ci.match(/- run: npm audit --audit-level=high$/gm) ?? []).length).toBe(2) // job test (push, PR) et job audit
  })
})

describe('nginx — limite de déploiement assumée (AGENTS.md §4 septies)', () => {
  it('AC-81 — la clé de débit est l’adresse du pair TCP : aucun set_real_ip_from ni real_ip_header (un X-Forwarded-For forgé ne choisit pas sa clé)', () => {
    // Derrière un proxy, tout arrive de son adresse : la limite devient globale tant que set_real_ip_from
    // n'est pas réglé sur l'adresse du proxy (et lui seul). Démonstration : nginx est exposé directement.
    expect(nginx).not.toMatch(/set_real_ip_from|real_ip_header|real_ip_recursive/)
    expect(nginx).not.toMatch(/limit_req_zone \$(http_x_forwarded_for|proxy_add_x_forwarded_for)/)
    expect(nginx).toMatch(/^\s*listen 80;$/m) // HTTP seul : TLS hors du périmètre de la démonstration
  })
})

describe('Rapports de violation CSP et intégrité des ressources (contrat §6.8, E41)', () => {
  const csp = /add_header Content-Security-Policy "([^"]+)"/.exec(nginx)?.[1] ?? ''
  const directives = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map(([name = '', ...values]) => [name, values.join(' ')]))

  it('AC-82 — la CSP envoie ses violations à E41 par report-uri, en-tête posé au niveau du serveur donc aussi sur les 429', () => {
    expect(directives['report-uri']).toBe('/api/v1/csp-reports')
    // report-to ferait ignorer report-uri par Chromium, qui n'envoie rien par l'API Reporting en HTTP (suivi 004, P9).
    expect(directives).not.toHaveProperty('report-to')
    // Une seule déclaration de l'en-tête, au niveau du serveur : aucune location ne l'écrase.
    expect(nginx.split('add_header Content-Security-Policy ')).toHaveLength(2)
    const start = nginx.indexOf('server {')
    const server = nginx.slice(start, nginx.indexOf('\n    location ', start)) // niveau server, avant la première location
    expect(server).toContain('add_header Content-Security-Policy')
    expect(/location @rate_limited \{([\s\S]+?)\n {4}\}/.exec(nginx)?.[1]).not.toContain('add_header')
  })

  it('AC-82 — nginx transmet à l’API un identifiant de corrélation par requête (X-Request-Id)', () => {
    const api = /location \/api\/ \{([^}]+)\}/.exec(nginx)?.[1] ?? ''
    expect(api).toContain('proxy_set_header X-Request-Id $request_id;')
  })

  it('AC-82 — le build pose puis vérifie l’intégrité (SRI sha384) de chaque script et feuille de style', () => {
    expect(pkg.scripts.build).toBe('tsc -b && vite build && node scripts/sri.mjs && node scripts/sri.mjs --check')
  })
})

