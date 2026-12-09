/// <reference types="vite/client" />

/** Réglages publics lus à la construction (recopiés dans le bundle : jamais de secret). */
interface ImportMetaEnv {
  readonly VITE_OIDC_AUTHORITY?: string
  readonly VITE_OIDC_CLIENT_ID?: string
}
