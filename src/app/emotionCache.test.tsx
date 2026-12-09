import { CacheProvider } from '@emotion/react'
import Button from '@mui/material/Button'
import { render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { createNonceCache } from './emotionCache'

afterEach(() => { document.head.innerHTML = '' })

describe('Cache Emotion', () => {
  it('AC-30 — chaque balise <style> injectée par Emotion porte le nonce de la balise méta', () => {
    document.head.innerHTML = '<meta property="csp-nonce" content="abc123">'

    render(<CacheProvider value={createNonceCache()}><Button>Valider</Button></CacheProvider>)

    const styles = [...document.querySelectorAll('style[data-emotion]')]
    expect(styles.length).toBeGreaterThan(0)
    for (const style of styles) expect(style).toHaveAttribute('nonce', 'abc123')
  })
})
