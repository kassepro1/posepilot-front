import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Link from '@mui/material/Link'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { Navigate, NavLink, Link as RouterLink, Outlet, useLocation } from 'react-router'
import { NotificationsLink } from '../features/notifications/components/NotificationsLink'
import { useMe } from '../shared/auth/me'
import { hasNotifications, navigationFor } from '../shared/auth/navigation'
import { hasSession } from '../shared/auth/session'
import { ErrorMessage } from '../shared/ui/ErrorMessage'
import { ROLE_LABELS } from '../shared/ui/labels'
import { Loading } from '../shared/ui/Loading'

const navLink = {
  color: 'text.secondary',
  '&:hover': { color: 'text.primary', bgcolor: 'transparent' },
  '&.active': { bgcolor: 'primary.light', color: 'primary.dark' },
}

/**
 * Garde d'affichage (pas de droit : l'API décide) : sans session, /login avec la page voulue, et rien
 * de l'application n'est rendu ni appelé. Dans le composant plutôt qu'un loader : le premier rendu reste
 * synchrone (écart au plan 004 §4, noté).
 */
export function Layout() {
  const location = useLocation()
  if (!hasSession()) {
    const returnTo = new URLSearchParams({ returnTo: location.pathname + location.search }).toString()
    return <Navigate to={`/login?${returnTo}`} replace />
  }
  return <SignedInLayout />
}

/** Entrées de menu selon `Me.roles` (E10) : affichage seulement, l'API décide des droits. */
function SignedInLayout() {
  const me = useMe()
  const items = me.data ? navigationFor(me.data.roles) : []
  return (
    <>
      <Link
        href="#main"
        sx={{ position: 'absolute', left: 8, top: -48, px: 1.5, py: 1, bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 1, zIndex: 1, '&:focus': { top: 8 } }}
      >
        Aller au contenu
      </Link>
      <AppBar sx={{ bgcolor: 'grey.50', borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg">
          {/* Sur un écran étroit, la barre passe à la ligne au lieu d'élargir la page (spec 010, AC-79 : six entrées au magasin). */}
          <Toolbar disableGutters variant="dense" sx={{ flexWrap: 'wrap', columnGap: { xs: 2, md: 5 }, rowGap: 0.5, minHeight: 56, py: { xs: 1, lg: 0 } }}>
            <Typography component="span" sx={{ fontWeight: 600, fontSize: '1.0625rem', letterSpacing: '-0.01em', color: 'primary.main' }}>
              PosePilot
            </Typography>
            <Box component="nav" aria-label="Navigation principale" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {items.map((item) => (
                <Button key={item.to} component={NavLink} to={item.to} sx={navLink}>{item.label}</Button>
              ))}
            </Box>
            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
              {me.data && hasNotifications(me.data.roles) && <NotificationsLink sx={navLink} />}
              {me.data && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  <Box component="span" data-testid="user-name" sx={{ color: 'text.primary', fontWeight: 500 }}>{me.data.name}</Box>
                  {me.data.roles.length > 0 && ` · ${me.data.roles.map((role) => ROLE_LABELS[role]).join(', ')}`}
                </Typography>
              )}
              {/* Un lien vers /logout (loader) : la déconnexion est une navigation, pas une action de l'écran. */}
              <Link component={RouterLink} to="/logout" variant="body2" underline="hover">Se déconnecter</Link>
            </Box>
          </Toolbar>
        </Container>
      </AppBar>
      <Container component="main" id="main" maxWidth="lg" sx={{ pt: { xs: 3, md: 4 }, pb: 8 }}>
        <Outlet />
      </Container>
    </>
  )
}

/** Accueil : la première entrée du menu, sinon un message (aucune donnée affichée). */
export function HomePage() {
  const me = useMe()
  if (me.isPending) return <Loading>Chargement…</Loading>
  if (me.isError) return <ErrorMessage error={me.error} />
  const first = navigationFor(me.data.roles)[0]
  if (first) return <Navigate to={first.to} replace />
  return <Typography>Aucun écran n’est encore disponible pour votre compte.</Typography>
}
