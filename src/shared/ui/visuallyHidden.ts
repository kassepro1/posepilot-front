/** Texte réservé aux lecteurs d'écran. En `sx`, `width: 1` voudrait dire 100 % : les tailles s'écrivent en pixels. */
export const visuallyHidden = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } as const
