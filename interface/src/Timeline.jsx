import { modelUpdates, signalDate } from './lib.js'

export default function Timeline() {
  return (
    <>
      <h1>Timeline</h1>
      {modelUpdates.length > 0 ? (
        <ol className="signals">
          {modelUpdates.map((update) => (
            <li key={update.id} className="signal update">
              <span className="model">{update.model}</span>
              <span className="title">
                {update.title}
                <span className="change">Visibility impact: {update.impact}</span>
              </span>
              <time className="date" dateTime={update.date}>
                {signalDate(update)}
              </time>
              <a
                className="source"
                href={update.sourceUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Source: ${update.model}, ${update.title}`}
              >
                Source
              </a>
              <span className={update.verified ? 'status confirmed' : 'status'}>
                {update.verified ? 'Confirmed' : 'Observed'}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="signals none">No data yet</p>
      )}
    </>
  )
}
