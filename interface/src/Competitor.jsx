import { useState } from 'react'
import Decision from './Decision.jsx'
import SignalTitle from './SignalTitle.jsx'
import { FILTERS, formatDate, signalDate, signalsFor } from './lib.js'

const CONFIDENCE = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
}

function Signal({ signal }) {
  const [open, setOpen] = useState(false)
  const whyId = `why-${signal.id}`

  return (
    <li className="signal">
      <span className="label">{signal.type}</span>
      <span className="title">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={whyId}
          onClick={() => setOpen(!open)}
        >
          <SignalTitle signal={signal} />
        </button>
        {!signal.verified && <span className="unverified">Unverified</span>}
      </span>
      <time className="date" dateTime={signal.date}>
        {signalDate(signal)}
      </time>
      <a
        className="source"
        href={signal.sourceUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Source: ${signal.title}`}
      >
        Source
      </a>
      <Decision value={signal.decision} />
      <div className="why" id={whyId} hidden={!open}>
        <p>{signal.why}</p>
        {signal.evidence && (
          <>
            <ul>
              {signal.evidence.map((job) => (
                <li key={job.url}>
                  <a href={job.url} target="_blank" rel="noreferrer">
                    {job.title}
                  </a>
                </li>
              ))}
            </ul>
            <p>
              {signal.team} · {CONFIDENCE[signal.confidence]}
            </p>
          </>
        )}
      </div>
    </li>
  )
}

export default function Competitor({ competitor }) {
  const [type, setType] = useState(null)
  const { name, digest } = competitor
  const signals = signalsFor(name).filter((s) => type === null || s.type === type)

  return (
    <>
      <h1>{name}</h1>
      <section className="digest" aria-labelledby="digest-title">
        <header>
          <h2 id="digest-title">Weekly digest</h2>
          <p className="muted">
            Week of <time dateTime={digest.weekOf}>{formatDate(digest.weekOf)}</time>
          </p>
        </header>
        {digest.items.length > 0 ? (
          <ul>
            {digest.items.slice(0, 3).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="empty">No data yet</p>
        )}
      </section>
      <div className="filters" role="group" aria-label="Filter signals">
        {FILTERS.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={type === filter.type}
            onClick={() => setType(filter.type)}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {signals.length > 0 ? (
          <ul className="signals">
            {signals.map((signal) => (
              <Signal key={signal.id} signal={signal} />
            ))}
          </ul>
        ) : (
          <p className="signals none">No data yet</p>
        )}
      </div>
    </>
  )
}
