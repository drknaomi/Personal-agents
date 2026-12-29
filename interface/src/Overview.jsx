import Decision from './Decision.jsx'
import SignalTitle from './SignalTitle.jsx'
import {
  TIMELINE_HREF,
  actorHref,
  competitors,
  keySignalsFor,
  modelUpdates,
  platforms,
  signalDate,
} from './lib.js'

function Card({ actor }) {
  const { name, move, decision, action } = actor
  const keySignals = keySignalsFor(actor)

  return (
    <article className="card">
      <header>
        <h3>
          <a href={actorHref(actor)}>{name}</a>
        </h3>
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

function Section({ title, actors }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      <div className="cards">
        {actors.map((actor) => (
          <Card key={actor.slug} actor={actor} />
        ))}
      </div>
    </section>
  )
}

export default function Overview() {
  const [latest] = modelUpdates

  return (
    <>
      <h1>
        <span>What changed.</span> <span>What to do.</span>
      </h1>
      {latest && (
        <a className="latest" href={TIMELINE_HREF}>
          <span className="muted">Latest model update</span>
          <span className="latest-title">
            {latest.model}: {latest.title}
          </span>
          <time className="date" dateTime={latest.date}>
            {signalDate(latest)}
          </time>
        </a>
      )}
      <Section title="Competitors" actors={competitors} />
      <Section title="AI platforms" actors={platforms} />
    </>
  )
}
