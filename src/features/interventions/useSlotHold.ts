import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useDebouncedValue } from '../../shared/ui/useDebouncedValue'
import { deleteHold, postHold } from './api'
import type { Hold, HoldRequest } from './types'

const UNMOUNTED = Symbol('unmounted')

/** E9 est idempotent ; en cas d'échec, le hold expire seul (contrat §5.3). */
const release = (interventionId: string, held: Hold) => deleteHold(interventionId, held.holdId).catch(() => undefined)

/**
 * Hold du formulaire de planification (contrat §5.2, §5.3). `choice` vaut le triplet complet
 * ou `null`, et doit garder son identité entre deux rendus (useMemo).
 * - pose 300 ms après le dernier changement du choix ;
 * - à chaque nouveau choix : libère l'ancien hold, puis pose le nouveau ;
 * - un seul appel en vol à la fois, le dernier choix gagne (une réponse périmée est libérée) ;
 * - libère au démontage (fermeture du formulaire, départ de la page, planification réussie)
 * et à la fermeture de l'onglet (`pagehide`).
 * Rend le hold tenu pour le choix courant, ou `null`.
 */
export function useSlotHold(interventionId: string, choice: HoldRequest | null, onRejected: (error: unknown) => void): Hold | null {
  const debounced = useDebouncedValue(choice, 300)
  const [hold, setHold] = useState<Hold | null>(null)
  const ref = useRef<{ queue: Promise<void>; held: Hold | null; wanted: HoldRequest | null | typeof UNMOUNTED }>({
    queue: Promise.resolve(),
    held: null,
    wanted: null,
  })
  const reject = useEffectEvent(onRejected)

  useEffect(() => {
    const state = ref.current
    state.wanted = debounced
    state.queue = state.queue.then(async () => {
      if (state.wanted !== debounced) return // un choix plus récent est en file : il gagne
      if (state.held) {
        const previous = state.held
        state.held = null
        setHold(null)
        await release(interventionId, previous)
      }
      if (!debounced) return
      try {
        const posted = await postHold(interventionId, debounced)
        if (state.wanted === debounced) {
          state.held = posted
          setHold(posted)
        } else {
          await release(interventionId, posted)
        }
      } catch (error) {
        if (state.wanted === debounced) reject(error)
      }
    })
  }, [debounced, interventionId])

  useEffect(() => {
    const state = ref.current
    const releaseHeld = () => {
      if (state.held) void release(interventionId, state.held)
      state.held = null
    }
    // Fermeture de l'onglet : le démontage ne part pas, `pagehide` si (DELETE en keepalive).
    window.addEventListener('pagehide', releaseHeld)
    return () => {
      window.removeEventListener('pagehide', releaseHeld)
      state.wanted = UNMOUNTED
      releaseHeld()
    }
  }, [interventionId])

  return debounced === choice ? hold : null
}
