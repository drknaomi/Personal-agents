import { useEffect, useRef, useSyncExternalStore } from 'react'
import Competitor from './Competitor.jsx'
import Overview from './Overview.jsx'
import { competitorFromHash, competitorHref, competitors } from './lib.js'

const subscribe = (onChange) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function NavLink({ href, active, children }) {
  return (
    <li>
      <a href={href} aria-current={active ? 'page' : undefined}>
        {children}
      </a>
    </li>
  )
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const current = competitorFromHash(hash)
  const page = current?.name ?? 'Overview'
  const mainRef = useRef(null)
  const previousPage = useRef(page)

  useEffect(() => {
    document.title = `${page} – Radar`
    if (previousPage.current === page) return
    previousPage.current = page
    // Keyboard and screen reader users land on the new page, not on a removed link.
    window.scrollTo(0, 0)
    mainRef.current.focus({ preventScroll: true })
  }, [page])

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Main">
        <p className="brand">Radar</p>
        <div className="nav-groups">
          <section>
            <h2 id="nav-general">General</h2>
            <ul aria-labelledby="nav-general">
              <NavLink href="#/" active={!current}>
                Overview
              </NavLink>
            </ul>
          </section>
          <section>
            <h2 id="nav-competitors">Competitors</h2>
            <ul aria-labelledby="nav-competitors">
              {competitors.map(({ name }) => (
                <NavLink key={name} href={competitorHref(name)} active={current?.name === name}>
                  {name}
                </NavLink>
              ))}
            </ul>
          </section>
        </div>
      </nav>
      <main ref={mainRef} tabIndex={-1}>
        {current ? <Competitor key={current.name} competitor={current} /> : <Overview />}
      </main>
    </div>
  )
}
