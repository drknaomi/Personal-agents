import { useSyncExternalStore } from 'react'

const KEY = 'radar:read'

function load() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY))
    return new Set(Array.isArray(ids) ? ids : [])
  } catch {
    return new Set()
  }
}

let read = load()
const listeners = new Set()
const notify = () => listeners.forEach((listener) => listener())

// Another tab changed the list.
window.addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return
  read = load()
  notify()
})

export function markRead(ids) {
  if (ids.every((id) => read.has(id))) return
  read = new Set([...read, ...ids])
  try {
    localStorage.setItem(KEY, JSON.stringify([...read]))
  } catch {
    // Storage is blocked or full: the list still works until the page closes.
  }
  notify()
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useRead = () => useSyncExternalStore(subscribe, () => read)
