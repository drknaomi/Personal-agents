import { useEffect, useRef, useState } from 'react'
import Decision from './Decision.jsx'
import SignalTitle from './SignalTitle.jsx'
import { UnreadDot } from './Unread.jsx'
import { signalDate } from './lib.js'
import { markRead } from './readStore.js'

const CONFIDENCE = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
}

function Signal({ signal, target }) {
  const [open, setOpen] = useState(target)
  const button = useRef(null)
  const whyId = `why-${signal.id}`
  const read = () => markRead([signal.id])

  useEffect(() => {
    if (!target) return
    markRead([signal.id])
    button.current.scrollIntoView({ block: 'center' })
    button.current.focus({ preventScroll: true })
  }, [target, signal.id])

  return (
    <li className="signal">
      <span className="label">{signal.type}</span>
      <span className="title">
        <UnreadDot signals={[signal]} />
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls={whyId}
          onClick={() => {
            setOpen(!open)
            read()
          }}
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
        onClick={read}
        onAuxClick={read}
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

export default function SignalList({ signals, targetId = null }) {
  if (signals.length === 0) return <p className="signals none">No data yet</p>
  return (
    <ul className="signals">
      {signals.map((signal) => (
        <Signal key={signal.id} signal={signal} target={signal.id === targetId} />
      ))}
    </ul>
  )
}
