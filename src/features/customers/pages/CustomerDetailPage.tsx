import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import type { Customer } from '../../../shared/api/types'
import { Absent } from '../../../shared/ui/Absent'
import { descriptionListSx } from '../../../shared/ui/descriptionList'
import { ErrorMessage } from '../../../shared/ui/ErrorMessage'
import { formatPhone } from '../../../shared/ui/format'
import { Loading } from '../../../shared/ui/Loading'
import { PageHeader } from '../../../shared/ui/PageHeader'
import { useCustomer } from '../api'
import { CustomerForm } from '../components/CustomerForm'

interface Props {
  /** Interventions du client, fournies par l'application (une feature n'importe pas une autre). */
  interventions: (customer: Customer) => ReactNode
}

/** Fiche client (E14) : coordonnées, modification (E15), interventions du client. */
export function CustomerDetailPage({ interventions }: Props) {
  const { id = '' } = useParams()
  const customer = useCustomer(id)
  const [editing, setEditing] = useState(false)

  if (customer.isPending) return <Page><Loading>Chargement du client…</Loading></Page>
  if (customer.isError) return <Page><ErrorMessage error={customer.error} /></Page>
  const { data } = customer

  return (
    <Page>
      <title>{`${data.name} · PosePilot`}</title>
      <PageHeader title={data.name}>
        {!editing && <Button variant="contained" onClick={() => { setEditing(true) }}>Modifier</Button>}
      </PageHeader>
      {editing ? (
        <Box sx={{ maxWidth: 420, mb: 5 }}>
          <CustomerForm
            key={data.id}
            title="Modifier le client"
            customer={data}
            onSaved={() => { setEditing(false) }}
            onCancel={() => { setEditing(false) }}
          />
        </Box>
      ) : (
        <Box component="dl" sx={{ ...descriptionListSx, mb: 5 }}>
          <div>
            <dt>E-mail</dt>
            <dd>{data.email ?? <Absent />}</dd>
          </div>
          <div>
            <dt>Téléphone</dt>
            <dd className="num">{data.phone ? formatPhone(data.phone) : <Absent />}</dd>
          </div>
          <div>
            <dt>Adresse</dt>
            <dd>{data.address ?? <Absent />}</dd>
          </div>
        </Box>
      )}
      <Box component="section" aria-labelledby="customer-interventions-title">
        <Typography variant="h2" id="customer-interventions-title">Interventions</Typography>
        {interventions(data)}
      </Box>
    </Page>
  )
}

function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <Link component={RouterLink} to="/customers" variant="body2" underline="hover" sx={{ display: 'inline-block', mb: 1.5 }}>
        ← Clients
      </Link>
      {children}
    </>
  )
}
