import createCache from '@emotion/cache'

/**
 * Cache Emotion dont chaque <style> porte le nonce CSP de la page. nginx remplace
 * `__CSP_NONCE__` dans index.html par un nonce par requête, le même que dans l'en-tête
 * `style-src 'nonce-…'` (plan 003 §4). Sans balise (tests), pas de nonce.
 */
export function createNonceCache() {
  const nonce = document.querySelector('meta[property="csp-nonce"]')?.getAttribute('content') ?? undefined
  return createCache({ key: 'css', nonce })
}
