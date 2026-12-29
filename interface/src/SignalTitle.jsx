import { formatDate } from './lib.js'

export default function SignalTitle({ signal }) {
  const { title, before, after, beforeDate, date } = signal
  return (
    <>
      {title}
      {before && after && (
        <span className="change">
          {before}
          {beforeDate && ` (${formatDate(beforeDate)})`} → {after}
          {beforeDate && ` (${formatDate(date)})`}
        </span>
      )}
    </>
  )
}
