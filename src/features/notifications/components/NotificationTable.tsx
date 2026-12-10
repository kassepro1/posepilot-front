import Chip from '@mui/material/Chip'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router'
import { BADGE_TONES } from '../../../shared/ui/badgeTones'
import { formatDateTime } from '../../../shared/ui/format'
import { READ_LABEL, UNREAD_LABEL } from '../../../shared/ui/labels'
import { notificationTarget } from '../target'
import type { Notification } from '../types'

/** Le message couvre toute la ligne : un seul arrêt clavier par ligne (comme les autres listes). */
const rowAction = { fontWeight: 'inherit', textAlign: 'left', color: 'inherit', textDecoration: 'none', '&:hover': { textDecoration: 'underline' }, '&::after': { content: '""', position: 'absolute', inset: 0 } }

interface Props {
  notifications: Notification[]
  /** Ouvrir une notification non lue la marque comme lue (E38) ; une notification lue n'envoie rien. */
  onOpen: (notification: Notification) => void
  /** Une lecture est en cours : le bouton « sur place » est désactivé (une seule requête). */
  busy: boolean
}

/**
 * Notifications dans l'ordre de E36 (les plus récentes d'abord : tri de l'API). Le message s'affiche en texte
 * (JSX échappe). Il mène à la cible (devis, intervention, fiche) ; sans cible et non lue, il marque comme lue.
 */
export function NotificationTable({ notifications, onOpen, busy }: Props) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Notification</TableCell>
            <TableCell>Reçue le</TableCell>
            <TableCell>État</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {notifications.map((notification) => {
            const target = notificationTarget(notification)
            const open = () => { if (!notification.read) onOpen(notification) }
            return (
              <TableRow key={notification.id} hover={target !== null || !notification.read} sx={{ position: 'relative' }}>
                <TableCell sx={{ overflowWrap: 'anywhere', fontWeight: notification.read ? 400 : 600, color: notification.read ? 'text.secondary' : 'text.primary' }}>
                  {target !== null ? (
                    <Link component={RouterLink} to={target} onClick={open} sx={rowAction}>{notification.message}</Link>
                  ) : !notification.read ? (
                    <Link component="button" type="button" onClick={open} disabled={busy} sx={{ ...rowAction, font: 'inherit', verticalAlign: 'baseline' }}>{notification.message}</Link>
                  ) : (
                    notification.message
                  )}
                </TableCell>
                <TableCell className="num" sx={{ color: 'text.secondary' }}>{formatDateTime(notification.createdAt)}</TableCell>
                <TableCell>
                  {notification.read
                    ? <Typography variant="body2" component="span" color="text.secondary">{READ_LABEL}</Typography>
                    : <Chip label={UNREAD_LABEL} {...BADGE_TONES.ongoing} />}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
