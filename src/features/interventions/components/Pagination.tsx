interface Props {
  page: number
  totalPages: number
  totalElements: number
  onPage: (page: number) => void
}

export function Pagination({ page, totalPages, totalElements, onPage }: Props) {
  return (
    <nav className="pagination" aria-label="Pagination">
      <p className="quiet num">
        {totalElements} intervention{totalElements > 1 ? 's' : ''} · page {page + 1} sur {Math.max(totalPages, 1)}
      </p>
      <div className="pagination-buttons">
        <button type="button" className="btn" disabled={page <= 0} onClick={() => { onPage(page - 1) }}>
          Précédent
        </button>
        <button type="button" className="btn" disabled={page + 1 >= totalPages} onClick={() => { onPage(page + 1) }}>
          Suivant
        </button>
      </div>
    </nav>
  )
}
