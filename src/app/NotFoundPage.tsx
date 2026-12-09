import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <>
      <title>Page introuvable · PosePilot</title>
      <header className="page-header">
        <h1>Page introuvable</h1>
      </header>
      <p>
        Cette adresse ne correspond à aucun écran. <Link to="/interventions">Revenir aux interventions</Link>
      </p>
    </>
  )
}
