import { useRef, useState } from 'react'
import { call, canEdit } from './api.js'

export default function AddPlayer() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)
  const toggle = useRef(null)
  if (!canEdit) return null

  const submit = async (event) => {
    event.preventDefault()
    const { name, url, group } = Object.fromEntries(new FormData(event.currentTarget))
    setSaving(true)
    setMessage(null)
    try {
      await call('POST', '/players', { name, url, group })
      setOpen(false)
      setMessage({ text: `${name.trim()} added` })
      toggle.current.focus()
    } catch (failure) {
      setMessage({ error: true, text: failure.message })
    }
    setSaving(false)
  }

  return (
    <div className="add">
      <button
        ref={toggle}
        type="button"
        className="pill"
        aria-expanded={open}
        aria-controls="add-player"
        onClick={() => {
          setOpen(!open)
          setMessage(null)
        }}
      >
        Add player
      </button>
      {open && (
        <form id="add-player" onSubmit={submit}>
          <label>
            Name
            <input name="name" required maxLength={40} autoComplete="off" autoFocus />
          </label>
          <label>
            URL
            <input
              name="url"
              type="url"
              required
              pattern="https://.+"
              title="The URL must start with https://"
              placeholder="https://"
              autoComplete="off"
            />
          </label>
          <label>
            Group
            <select name="group">
              <option value="competitor">Competitor</option>
              <option value="platform">AI platform</option>
            </select>
          </label>
          <button type="submit" className="pill solid" disabled={saving}>
            Add
          </button>
        </form>
      )}
      <p className={message?.error ? 'error' : 'muted'} role="status">
        {message?.text}
      </p>
    </div>
  )
}
