import { useState } from 'react'
import SignalList from './SignalList.jsx'
import TierButton from './TierButton.jsx'
import { MarkAllRead } from './Unread.jsx'
import { currentWeek, digestFor, filtersFor, formatDay, signalDate, signalHref, signalsFor } from './lib.js'

function DigestLine({ signal, text }) {
  return (
    <>
      <a href={signalHref(signal)}>{text}</a>
      <time className="date" dateTime={signal.date}>
        {signalDate(signal)}
      </time>
    </>
  )
}

function Digest({ player }) {
  const { items, latest } = digestFor(player)
  const week = currentWeek()

  return (
    <section className="digest" aria-labelledby="digest-title">
      <header>
        <h2 id="digest-title">Weekly digest</h2>
        <p className="muted">
          Week of <time dateTime={week}>{formatDay(week)}</time>
        </p>
      </header>
      {items.length > 0 && (
        <ul>
          {items.map((item) => (
            <li key={item.signal.id}>
              <DigestLine {...item} />
            </li>
          ))}
        </ul>
      )}
      {items.length === 0 && latest && (
        <>
          <p className="empty">Quiet week</p>
          <h3>Latest</h3>
          <p className="line">
            <DigestLine signal={latest} text={latest.title} />
          </p>
        </>
      )}
      {!latest && <p className="empty">No data yet</p>}
    </section>
  )
}

export default function Player({ player, signalId }) {
  const [type, setType] = useState(null)
  const all = signalsFor(player)

  return (
    <>
      <div className="page-head">
        <h1>{player.name}</h1>
        {player.status === 'pending' && <span className="unverified">Pending</span>}
        <div className="actions">
          <MarkAllRead signals={all} />
          <TierButton player={player} />
        </div>
      </div>
      <Digest player={player} />
      <div className="filters" role="group" aria-label="Filter signals">
        {filtersFor(player).map((filter) => (
          <button
            key={filter.label}
            type="button"
            className="pill"
            aria-pressed={type === filter.type}
            onClick={() => setType(filter.type)}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <SignalList
          signals={all.filter((s) => type === null || s.type === type)}
          targetId={signalId}
        />
      </div>
    </>
  )
}
