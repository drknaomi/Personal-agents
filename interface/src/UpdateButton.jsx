import { useEffect, useState } from 'react'
import { call, canEdit } from './api.js'
import updates from './data/updates.json'
import { formatDateTime } from './lib.js'

const POLL_MS = 2000

export default function UpdateButton() {
  const [status, setStatus] = useState({ state: 'idle', error: null })
  const updating = status.state === 'updating'

  useEffect(() => {
    if (!canEdit) return
    call('GET', '/status').then(
      // "Done" is news only to whoever saw the update run.
      (first) => first.state !== 'done' && setStatus(first),
      () => {},
    )
  }, [])

  useEffect(() => {
    if (!updating) return undefined
    const timer = setInterval(() => {
      call('GET', '/status').then(setStatus, (failure) =>
        setStatus({ state: 'failed', error: failure.message }),
      )
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [updating])

  const start = async () => {
    setStatus({ state: 'updating', error: null })
    try {
      setStatus(await call('POST', '/update'))
    } catch (failure) {
      setStatus({ state: 'failed', error: failure.message })
    }
  }

  return (
    <div className="updater">
      {canEdit && (
        <>
          <button type="button" className="pill" aria-disabled={updating} onClick={updating ? undefined : start}>
            Update
          </button>
          <p role="status">
            {updating && 'Updating'}
            {status.state === 'done' && 'Done'}
            {status.state === 'failed' && `Failed: ${status.error}`}
          </p>
        </>
      )}
      <p className="muted">
        Last updated <time dateTime={updates.lastUpdated}>{formatDateTime(updates.lastUpdated)}</time>
      </p>
    </div>
  )
}
