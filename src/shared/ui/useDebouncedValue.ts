import { useEffect, useState } from 'react'

/**
 * La valeur, mais seulement après `delayMs` sans changement (recherche, pose d'un hold).
 * Le nettoyage annule la temporisation : ni appel après démontage, ni doublon en StrictMode.
 * Une valeur objet doit garder son identité entre deux rendus (useMemo), sinon le délai repart.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => { setDebounced(value) }, delayMs)
    return () => { clearTimeout(timer) }
  }, [value, delayMs])
  return debounced
}
