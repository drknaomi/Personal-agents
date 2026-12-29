import { markRead, useRead } from './readStore.js'

export function UnreadDot({ signals }) {
  const read = useRead()
  if (signals.every((s) => read.has(s.id))) return null
  return (
    <span className="dot">
      <span className="sr-only">Unread</span>
    </span>
  )
}

export function MarkAllRead({ signals }) {
  const read = useRead()
  if (signals.every((s) => read.has(s.id))) return null
  return (
    <button
      type="button"
      className="pill"
      onClick={() => {
        markRead(signals.map((s) => s.id))
        // The button disappears: keep the keyboard on the page.
        document.querySelector('main').focus({ preventScroll: true })
      }}
    >
      Mark all as read
    </button>
  )
}
