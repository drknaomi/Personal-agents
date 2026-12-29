import { useState } from 'react'
import { call, canEdit } from './api.js'

export default function TierButton({ player }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  if (!canEdit) return null
  const toMain = player.tier === 'other'

  const move = async () => {
    setSaving(true)
    setError(null)
    try {
      await call('PATCH', '/players', { id: player.id, tier: toMain ? 'main' : 'other' })
    } catch (failure) {
      setError(failure.message)
    }
    setSaving(false)
  }

  return (
    <>
      <button
        type="button"
        className="pill"
        disabled={saving}
        aria-label={`${toMain ? 'Give own page' : 'Move to Others'}: ${player.name}`}
        onClick={move}
      >
        {toMain ? 'Give own page' : 'Move to Others'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
