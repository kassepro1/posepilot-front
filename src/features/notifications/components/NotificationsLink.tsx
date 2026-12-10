import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { SxProps, Theme } from '@mui/material/styles'
import { NavLink } from 'react-router'
import { NOTIFICATIONS_LABEL, notificationsLinkLabel } from '../../../shared/ui/labels'
import { useUnreadCount } from '../api'

/**
 * Lien « Notifications » de la barre et nombre de non lues (E37). Le nombre est dans le nom du lien
 * (« Notifications, 3 non lues ») : un lecteur d'écran l'entend quand il y arrive, sans région « live » qui le
 * réannoncerait à chaque interrogation. Erreur de E37 : rien n'est affiché (un `401` ferme la session, AC-36).
 */
export function NotificationsLink({ sx }: { sx?: SxProps<Theme> }) {
  const unread = useUnreadCount()
  const count = unread.data?.count ?? 0
  return (
    <Button component={NavLink} to="/notifications" aria-label={notificationsLinkLabel(count)} sx={sx}>
      {NOTIFICATIONS_LABEL}
      {count > 0 && (
        <Box
          component="span"
          className="num"
          sx={{ ml: 0.75, minWidth: 20, height: 20, px: 0.75, borderRadius: 10, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.75rem', fontWeight: 600, lineHeight: '20px', textAlign: 'center' }}
        >
          {count}
        </Box>
      )}
    </Button>
  )
}
