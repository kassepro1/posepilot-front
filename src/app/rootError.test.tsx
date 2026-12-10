import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GENERIC_ERROR } from '../shared/api/ApiError'
import { mockApi } from '../test/api'
import { renderAt } from '../test/render'

// Un écran qui lève une erreur de rendu (bogue) : la page « introuvable » sert de cobaye.
vi.mock('./NotFoundPage', () => ({
  NotFoundPage: () => { throw new Error('Boom at secretFunction (src/app/NotFoundPage.tsx:12:7)') },
}))

describe('Erreur inattendue', () => {
  it('AC-13 — un écran qui lève une erreur affiche le message générique, jamais la trace ni le message de l’erreur', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined) // React et le routeur journalisent l'erreur
    mockApi({})
    renderAt('/nowhere')

    expect(await screen.findByRole('alert')).toHaveTextContent(GENERIC_ERROR)
    const text = document.body.textContent
    expect(text).not.toMatch(/Boom|secretFunction|NotFoundPage\.tsx|Unexpected Application Error|\bat\s+\S+\s+\(/)
    expect(screen.getByRole('link', { name: /Revenir à l’accueil/ })).toHaveAttribute('href', '/')
  })
})
