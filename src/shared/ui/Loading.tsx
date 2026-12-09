export function Loading({ children = 'Chargement…' }: { children?: string }) {
  return (
    <p role="status" className="quiet">
      {children}
    </p>
  )
}
