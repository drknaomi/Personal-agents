import { useEffect, useRef, useSyncExternalStore } from 'react'
import Actor from './Actor.jsx'
import Overview from './Overview.jsx'
import Timeline from './Timeline.jsx'
import { TIMELINE_HREF, actorFromHash, actorHref, competitors, platforms } from './lib.js'

const actorLinks = (actors) =>
  actors.map((actor) => ({ label: actor.name, href: actorHref(actor) }))

const MENU = [
  { title: 'General', links: [{ label: 'Overview', href: '#/' }] },
  { title: 'Competitors', links: actorLinks(competitors) },
  { title: 'AI platforms', links: actorLinks(platforms) },
  { title: 'Models', links: [{ label: 'Timeline', href: TIMELINE_HREF }] },
]

const pageFromHash = (hash) => {
  const actor = actorFromHash(hash)
  if (actor) return { name: actor.name, content: <Actor key={actor.slug} actor={actor} /> }
  if (hash.toLowerCase() === TIMELINE_HREF) return { name: 'Timeline', content: <Timeline /> }
  return { name: 'Overview', content: <Overview /> }
}

const subscribe = (onChange) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const { name: page, content } = pageFromHash(hash)
  const mainRef = useRef(null)
  const navRef = useRef(null)
  const previousPage = useRef(page)

  useEffect(() => {
    document.title = `${page} – Radar`
    // On mobile the menu scrolls sideways: keep the current page in view.
    navRef.current
      .querySelector('[aria-current]')
      .scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (previousPage.current === page) return
    previousPage.current = page
    // Keyboard and screen reader users land on the new page, not on a removed link.
    window.scrollTo(0, 0)
    mainRef.current.focus({ preventScroll: true })
  }, [page])

  return (
    <div className="app">
      <nav ref={navRef} className="sidebar" aria-label="Main">
        <p className="brand">Radar</p>
        <div className="nav-groups">
          {MENU.map(({ title, links }) => (
            <section key={title}>
              <h2>{title}</h2>
              <ul aria-label={title}>
                {links.map(({ label, href }) => (
                  <li key={href}>
                    <a href={href} aria-current={label === page ? 'page' : undefined}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </nav>
      <main ref={mainRef} tabIndex={-1}>
        {content}
      </main>
    </div>
  )
}
