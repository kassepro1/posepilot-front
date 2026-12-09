import { NavLink, Outlet } from 'react-router'

export function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">
        Aller au contenu
      </a>
      <header className="topbar">
        <span className="logo">PosePilot</span>
        <nav aria-label="Navigation principale">
          <NavLink to="/interventions">Interventions</NavLink>
          <NavLink to="/artisans">Artisans</NavLink>
        </nav>
      </header>
      <main id="main" className="main">
        <Outlet />
      </main>
    </>
  )
}
