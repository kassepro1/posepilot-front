import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Link from '@mui/material/Link'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { NavLink, Outlet } from 'react-router'

const navLink = {
  color: 'text.secondary',
  '&:hover': { color: 'text.primary', bgcolor: 'transparent' },
  '&.active': { bgcolor: 'primary.light', color: 'primary.dark' },
}

export function Layout() {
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
          <Toolbar disableGutters variant="dense" sx={{ gap: { xs: 2, md: 5 }, minHeight: 56 }}>
            <Typography component="span" sx={{ fontWeight: 600, fontSize: '1.0625rem', letterSpacing: '-0.01em', color: 'primary.main' }}>
              PosePilot
            </Typography>
            <Box component="nav" aria-label="Navigation principale" sx={{ display: 'flex', gap: 0.5 }}>
              <Button component={NavLink} to="/interventions" sx={navLink}>Interventions</Button>
              <Button component={NavLink} to="/artisans" sx={navLink}>Artisans</Button>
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
