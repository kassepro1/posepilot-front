import { useEffect, useEffectEvent, useState } from 'react'
import { useDebouncedValue } from './useDebouncedValue'
import { normalizeQuery } from './urlParams'

/**
 * Champ de recherche relié à `q` de l'URL : la frappe est immédiate dans le champ, `onSearch` part
 * 300 ms après la dernière touche (valeur normalisée, seulement si elle change). Si `q` change par
 * ailleurs (retour arrière), le champ se resynchronise.
 */
export function useSearchText(urlQuery: string | undefined, onSearch: (q: string | undefined) => void) {
  const [text, setText] = useState(urlQuery ?? '')
  const [seen, setSeen] = useState(urlQuery)
  if (urlQuery !== seen) {
    setSeen(urlQuery)
    if (normalizeQuery(text) !== urlQuery) setText(urlQuery ?? '')
  }
  const debouncedText = useDebouncedValue(text, 300)
  const apply = useEffectEvent((value: string) => {
    const q = normalizeQuery(value)
    if (q !== urlQuery) onSearch(q)
  })
  useEffect(() => { apply(debouncedText) }, [debouncedText])
  return [text, setText] as const
}
