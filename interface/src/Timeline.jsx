import { useEffect, useRef } from 'react'
import { MarkAllRead, UnreadDot } from './Unread.jsx'
import { modelUpdates, signalDate } from './lib.js'
import { markRead } from './readStore.js'

function Update({ update, target }) {
  const source = useRef(null)
  const read = () => markRead([update.id])

  useEffect(() => {
    if (!target) return
    markRead([update.id])
    source.current.scrollIntoView({ block: 'center' })
    source.current.focus({ preventScroll: true })
  }, [target, update.id])

  return (
    <li className="signal update">
      <span className="model">{update.model}</span>
      <span className="title">
        <UnreadDot signals={[update]} />
        {update.title}
        <span className="change">Visibility impact: {update.impact}</span>
      </span>
      <time className="date" dateTime={update.date}>
        {signalDate(update)}
      </time>
      <a
        ref={source}
        className="source"
        href={update.sourceUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Source: ${update.model}, ${update.title}`}
        onClick={read}
        onAuxClick={read}
      >
        Source
      </a>
      <span className={update.verified ? 'status confirmed' : 'status'}>
        {update.verified ? 'Confirmed' : 'Observed'}
      </span>
    </li>
  )
}

export default function Timeline({ signalId }) {
  return (
    <>
      <div className="page-head">
        <h1>Timeline</h1>
        <div className="actions">
          <MarkAllRead signals={modelUpdates} />
        </div>
      </div>
      {modelUpdates.length > 0 ? (
        <ol className="signals">
          {modelUpdates.map((update) => (
            <Update key={update.id} update={update} target={update.id === signalId} />
          ))}
        </ol>
      ) : (
        <p className="signals none">No data yet</p>
      )}
    </>
  )
}
