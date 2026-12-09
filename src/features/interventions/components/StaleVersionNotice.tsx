/** Réponse `409 STALE_VERSION` : phrase fixe (le `detail` n'est pas contractuel), jamais de réessai seul. */
export function StaleVersionNotice({ onReload }: { onReload: () => void }) {
  return (
    <div role="alert" className="alert alert-row">
      <p>L’intervention a été modifiée entre-temps.</p>
      <button type="button" className="btn" onClick={onReload}>
        Recharger
      </button>
    </div>
  )
}
