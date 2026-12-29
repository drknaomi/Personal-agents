import { useEffect, useRef, useSyncExternalStore } from 'react'
import Others from './Others.jsx'
import Overview from './Overview.jsx'
import Player from './Player.jsx'
import Timeline from './Timeline.jsx'
import { UnreadDot } from './Unread.jsx'
import UpdateButton from './UpdateButton.jsx'
import {
  GROUPS,
  OTHERS_HREF,
  OVERVIEW_HREF,
  TIMELINE_HREF,
  modelUpdates,
  parseHash,
  playerHref,
  playersIn,
  signalsFor,
} from './lib.js'

const others = GROUPS.flatMap(({ group }) => playersIn('other', group))

const MENU = [
  {
    title: 'General',
    links: [
      { label: 'Overview', href: OVERVIEW_HREF, signals: [] },
      { label: 'Others', href: OTHERS_HREF, signals: others.flatMap(signalsFor) },
    ],
  },
  ...GROUPS.map(({ group, title }) => ({
    title,
    links: playersIn('main', group).map((player) => ({
      label: player.name,
      href: playerHref(player),
      signals: signalsFor(player),
    })),
  })),
  { title: 'Models', links: [{ label: 'Timeline', href: TIMELINE_HREF, signals: modelUpdates }] },
]

function pageFromHash(hash) {
  const { page, player, signalId } = parseHash(hash)
  if (player) {
    return {
      name: player.name,
      menuHref: player.tier === 'main' ? playerHref(player) : OTHERS_HREF,
      signalId,
      content: <Player key={hash} player={player} signalId={signalId} />,
    }
  }
  if (`#/${page}` === TIMELINE_HREF) {
    return {
      name: 'Timeline',
      menuHref: TIMELINE_HREF,
      signalId,
      content: <Timeline signalId={signalId} />,
    }
  }
  if (`#/${page}` === OTHERS_HREF) {
    return { name: 'Others', menuHref: OTHERS_HREF, content: <Others /> }
  }
  return { name: 'Overview', menuHref: OVERVIEW_HREF, content: <Overview /> }
}

const subscribe = (onChange) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const { name: page, menuHref, signalId, content } = pageFromHash(hash)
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
    // A linked signal takes the focus itself.
    if (signalId) return
    // Keyboard and screen reader users land on the new page, not on a removed link.
    window.scrollTo(0, 0)
    mainRef.current.focus({ preventScroll: true })
  }, [page, menuHref, signalId])

  return (
    <div className="app">
      <nav ref={navRef} className="sidebar" aria-label="Main">
        <p className="brand">Radar</p>
        <div className="nav-groups">
          {MENU.map(({ title, links }) => (
            <section key={title}>
              <h2>{title}</h2>
              <ul aria-label={title}>
                {links.map(({ label, href, signals }) => (
                  <li key={href}>
                    <a href={href} aria-current={href === menuHref ? 'page' : undefined}>
                      {label} <UnreadDot signals={signals} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <UpdateButton />
      </nav>
      <main ref={mainRef} tabIndex={-1}>
        {content}
      </main>
    </div>
  )
}
