/** Liste de libellés et valeurs (`<dl>`) en grille : détail d'une intervention, fiche client. */
export const descriptionListSx = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  gap: '20px 32px',
  m: 0,
  mt: 1,
  '& dt': { fontSize: '0.8125rem', color: 'text.secondary', mb: 0.25 },
  '& dd': { m: 0 },
}
