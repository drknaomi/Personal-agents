import actors from './data/actors.json'
import signals from './data/signals.json'

const DAY = 24 * 60 * 60 * 1000
const RECENT_DAYS = 90
const MAX_KEY_SIGNALS = 3

export const competitors = actors.filter((a) => a.group === 'competitor')
export const platforms = actors.filter((a) => a.group === 'platform')

const COMPETITOR_FILTERS = [
  { label: 'All', type: null },
  { label: 'Releases', type: 'Release' },
  { label: 'Pricing', type: 'Pricing' },
  { label: 'Hires', type: 'Hire' },
  { label: 'User voice', type: 'Voice' },
  { label: 'Messaging', type: 'Messaging' },
]

const PLATFORM_FILTERS = [
  { label: 'All', type: null },
  { label: 'Business', type: 'Business' },
  { label: 'Releases', type: 'Release' },
  { label: 'Messaging', type: 'Messaging' },
]

export const filtersFor = (actor) =>
  actor.group === 'platform' ? PLATFORM_FILTERS : COMPETITOR_FILTERS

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

const byNewest = (a, b) => b.date.localeCompare(a.date)

// Model updates live in the timeline, not on actor pages.
export const signalsFor = (actor) =>
  signals.filter((s) => s.actor === actor.name && s.group === actor.group).sort(byNewest)

export const keySignalsFor = (actor) =>
  signalsFor(actor)
    .filter((s) => s.key && ageInDays(s.date) < RECENT_DAYS)
    .slice(0, MAX_KEY_SIGNALS)

export const modelUpdates = signals.filter((s) => s.group === 'model').sort(byNewest)

export const TIMELINE_HREF = '#/timeline'

export const actorHref = (actor) => `#/${actor.slug}`

export const actorFromHash = (hash) =>
  actors.find((actor) => actorHref(actor) === hash.toLowerCase())
