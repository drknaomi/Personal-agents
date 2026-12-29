import Decision from './Decision.jsx'
import Recommendation from './Recommendation.jsx'
import SignalTitle from './SignalTitle.jsx'
import { MarkAllRead, UnreadDot } from './Unread.jsx'
import {
  GROUPS,
  allSignals,
  keySignalsFor,
  modelUpdates,
  playerHref,
  playersIn,
  signalDate,
  signalHref,
  signalsFor,
} from './lib.js'

function Card({ player }) {
  const { name, status, summary } = player
  const keySignals = keySignalsFor(player)
  const emptyText = signalsFor(player).length > 0 ? 'No recent change' : 'No data yet'

  return (
    <article className="card">
      <header>
        <h3>
          <a href={playerHref(player)}>{name}</a>
        </h3>
        {summary && <p className="muted">{summary.move}</p>}
        {status === 'pending' && <span className="unverified">Pending</span>}
      </header>
      {keySignals.length > 0 ? (
        <ul className="facts">
          {keySignals.map((signal) => (
            <li key={signal.id}>
              <span className="label">{signal.type}</span>
              <span className="title">
                <UnreadDot signals={[signal]} />
                <a href={signalHref(signal)}>
                  <SignalTitle signal={signal} />
                </a>
              </span>
              <time className="date" dateTime={signal.date}>
                {signalDate(signal)}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="facts empty">{emptyText}</p>
      )}
      {summary && (
        <footer>
          <Decision value={summary.decision} />
          <span>{summary.action}</span>
        </footer>
      )}
    </article>
  )
}

export default function Overview() {
  const [latest] = modelUpdates

  return (
    <>
      <Recommendation />
      <div className="page-head">
        <h1>
          <span>What changed.</span> <span>What to do.</span>
        </h1>
        <div className="actions">
          <MarkAllRead signals={allSignals} />
        </div>
      </div>
      {latest && (
        <a className="latest" href={signalHref(latest)}>
          <span className="muted">Latest model update</span>
          <span className="latest-title">
            <UnreadDot signals={[latest]} />
            {latest.model}: {latest.title}
          </span>
          <time className="date" dateTime={latest.date}>
            {signalDate(latest)}
          </time>
        </a>
      )}
      {GROUPS.map(({ group, title }) => (
        <section key={group} className="section">
          <h2>{title}</h2>
          <div className="cards">
            {playersIn('main', group).map((player) => (
              <Card key={player.id} player={player} />
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
