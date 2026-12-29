import competitors from './data/competitors.json'
import signals from './data/signals.json'

const DAY = 24 * 60 * 60 * 1000
const RECENT_DAYS = 90
const MAX_KEY_SIGNALS = 3

export { competitors }

export const FILTERS = [
  { label: 'All', type: null },
  { label: 'Releases', type: 'Release' },
  { label: 'Pricing', type: 'Pricing' },
  { label: 'Hires', type: 'Hire' },
  { label: 'User voice', type: 'Voice' },
]

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

// Dates are calendar days: parse and format in UTC so they never shift.
export const formatDate = (iso) => dateFormat.format(new Date(iso))

export const signalDate = ({ date, dateType }) =>
  dateType === 'seen' ? `Seen ${formatDate(date)}` : formatDate(date)

const ageInDays = (iso) => {
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return (today - Date.parse(iso)) / DAY
}

export const signalsFor = (name) =>
  signals
    .filter((s) => s.competitor === name)
    .sort((a, b) => b.date.localeCompare(a.date))

export const keySignalsFor = (name) =>
  signalsFor(name)
    .filter((s) => s.key && ageInDays(s.date) < RECENT_DAYS)
    .slice(0, MAX_KEY_SIGNALS)

export const competitorHref = (name) => `#/${encodeURIComponent(name.toLowerCase())}`

export const competitorFromHash = (hash) =>
  competitors.find((c) => competitorHref(c.name) === hash.toLowerCase())
