import type { Artisan } from '../../../shared/api/types'
import { formatPhone } from '../../../shared/ui/format'
import { TRADE_LABELS } from '../../../shared/ui/labels'

export function ArtisanTable({ artisans }: { artisans: Artisan[] }) {
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Nom</th>
            <th scope="col">Métier</th>
            <th scope="col">Téléphone</th>
            <th scope="col">État</th>
          </tr>
        </thead>
        <tbody>
          {artisans.map((artisan) => (
            <tr key={artisan.id}>
              <td>{artisan.name}</td>
              <td>{TRADE_LABELS[artisan.trade]}</td>
              <td className="num">{formatPhone(artisan.phone)}</td>
              <td>
                <span className="badge" data-active={artisan.active}>
                  {artisan.active ? 'Actif' : 'Inactif'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
