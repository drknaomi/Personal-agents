import Decision from './Decision.jsx'
import SignalTitle from './SignalTitle.jsx'
import { competitorHref, competitors, keySignalsFor, signalDate } from './lib.js'

function Card({ competitor }) {
  const { name, move, decision, action } = competitor
  const keySignals = keySignalsFor(name)

  return (
    <article className="card">
      <header>
        <h2>
          <a href={competitorHref(name)}>{name}</a>
        </h2>
        <p className="muted">{move}</p>
      </header>
      {keySignals.length > 0 ? (
        <ul className="facts">
          {keySignals.map((signal) => (
            <li key={signal.id}>
              <span className="label">{signal.type}</span>
              <span className="title">
                <SignalTitle signal={signal} />
              </span>
              <time className="date" dateTime={signal.date}>
                {signalDate(signal)}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="facts empty">No recent change</p>
      )}
      <footer>
        <Decision value={decision} />
        <span>{action}</span>
      </footer>
    </article>
  )
}

export default function Overview() {
  return (
    <>
      <h1>
        <span>{competitors.length} competitors.</span> <span>{competitors.length} decisions.</span>
      </h1>
      <div className="cards">
        {competitors.map((competitor) => (
          <Card key={competitor.name} competitor={competitor} />
        ))}
      </div>
    </>
  )
}
