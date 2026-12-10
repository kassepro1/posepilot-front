import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../../shared/ui/EmptyState'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { NOTIFICATIONS_LABEL } from '../../../shared/ui/labels'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { Pagination } from '../../../shared/ui/Pagination'
import { useMarkRead, useNotifications } from '../api'
import { NotificationTable } from '../components/NotificationTable'
import { readNotificationListParams, writeNotificationListParams } from '../listParams'
import type { NotificationListParams } from '../types'

/**
 * « Notifications » (E36), pour tout utilisateur connecté : l'API ne renvoie que les siennes. Ouvrir une non lue
 * la marque comme lue (E38) ; liste et pastille sont alors relues.
 */
export function NotificationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = readNotificationListParams(searchParams)
  const notifications = useNotifications(params)
  const markRead = useMarkRead()
  const navigate = (next: NotificationListParams) => { setSearchParams(writeNotificationListParams(next)) }

  return (
    <>
      <title>{`${NOTIFICATIONS_LABEL} · PosePilot`}</title>
      <PageHeader title={NOTIFICATIONS_LABEL} />
      <FormControlLabel
        sx={{ mb: 1.5 }}
        label="Non lues seulement"
        control={<Checkbox size="small" checked={params.unreadOnly} onChange={(e) => { navigate({ unreadOnly: e.target.checked, page: 0 }) }} />}
      />
      {markRead.isError && <ErrorMessage error={markRead.error} />}
      {notifications.isPending ? (
        <Loading>Chargement des notifications…</Loading>
      ) : notifications.isError ? (
        <ErrorMessage error={notifications.error} />
      ) : (
        <>
          {notifications.data.content.length === 0 ? (
            <EmptyState>{params.unreadOnly ? 'Aucune notification non lue.' : 'Aucune notification.'}</EmptyState>
          ) : (
            <NotificationTable
              notifications={notifications.data.content}
              busy={markRead.isPending}
              onOpen={(notification) => { if (!markRead.isPending) markRead.mutate(notification.id) }}
            />
          )}
          {notifications.data.totalElements > 0 && (
            <Pagination
              unit="notification"
              page={params.page}
              totalPages={notifications.data.totalPages}
              totalElements={notifications.data.totalElements}
              onPage={(page) => { navigate({ ...params, page }) }}
            />
          )}
        </>
      )}
    </>
  )
}
