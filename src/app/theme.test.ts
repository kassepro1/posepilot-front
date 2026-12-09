import { describe, expect, it } from 'vitest'

// Tout le code applicatif (tests exclus), lu en texte brut.
const sources = import.meta.glob<string>(['/src/**/*', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })
const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i

describe('Thème', () => {
  it('AC-32 — aucune couleur littérale hors de src/app/theme.ts, aucun fichier .css applicatif', () => {
    const files = Object.keys(sources)
    expect(files).toContain('/src/app/theme.ts')
    expect(files.filter((file) => file.endsWith('.css'))).toEqual([])
    expect(files.filter((file) => file !== '/src/app/theme.ts' && COLOR.test(sources[file] ?? ''))).toEqual([])
  })
})
