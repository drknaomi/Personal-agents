import actors from './data/actors.json'
import players from './data/players.json'
import signals from './data/signals.json'
import { mondayOf, todayInParis } from './week.js'

const DAY = 24 * 60 * 60 * 1000
const RECENT_DAYS = 90
const MAX_KEY_SIGNALS = 3
const MAX_DIGEST_LINES = 3

export const allPlayers = players.map((player) => ({
  ...player,
  summary: actors.find((actor) => actor.id === player.id) ?? null,
}))

export const playersIn = (tier, group) =>
  allPlayers.filter((p) => p.tier === tier && p.group === group)

export const GROUPS = [
  { group: 'competitor', title: 'Competitors' },
  { group: 'platform', title: 'AI platforms' },
]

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

export const filtersFor = (player) =>
  player.group === 'platform' ? PLATFORM_FILTERS : COMPETITOR_FILTERS

const formatter = (options) => {
  const format = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options })
  // Dates are calendar days: parse and format in UTC so they never shift.
  return (iso) => format.format(new Date(iso))
}

export const formatDate = formatter({ month: 'short', day: 'numeric', year: 'numeric' })
export const formatDay = formatter({ month: 'short', day: 'numeric' })
export const formatDateTime = formatter({
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Europe/Paris',
})

export const signalDate = ({ date, dateType }) =>
  dateType === 'seen' ? `Seen ${formatDate(date)}` : formatDate(date)

const ageInDays = (iso) => (Date.parse(todayInParis()) - Date.parse(iso)) / DAY

export const currentWeek = () => mondayOf(todayInParis())

const byNewest = (a, b) => b.date.localeCompare(a.date)

export const allSignals = signals

export const signalById = (id) => signals.find((s) => s.id === id)

// Model updates live in the timeline, not on player pages.
export const signalsFor = (player) =>
  signals.filter((s) => s.actor === player.name && s.group === player.group).sort(byNewest)

export const keySignalsFor = (player) =>
  signalsFor(player)
    .filter((s) => s.key && ageInDays(s.date) < RECENT_DAYS)
    .slice(0, MAX_KEY_SIGNALS)

// This week's news only. The digest gives the wording when it covers a signal.
export function digestFor(player) {
  const all = signalsFor(player)
  const lines = player.summary?.digest ?? []
  const rank = (signal) => {
    const index = lines.findIndex((line) => line.signalId === signal.id)
    return index === -1 ? lines.length : index
  }
  const items = all
    .filter((s) => mondayOf(s.date) === currentWeek())
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_DIGEST_LINES)
    .map((signal) => ({ signal, text: lines[rank(signal)]?.text ?? signal.title }))
  return { items, latest: all[0] ?? null }
}

export const modelUpdates = signals.filter((s) => s.group === 'model').sort(byNewest)

export const OVERVIEW_HREF = '#/'
export const OTHERS_HREF = '#/others'
export const TIMELINE_HREF = '#/timeline'

export const playerHref = (player) => `#/${player.id}`

export const signalHref = (signal) =>
  signal.group === 'model'
    ? `${TIMELINE_HREF}/${signal.id}`
    : `${playerHref(allPlayers.find((p) => p.name === signal.actor))}/${signal.id}`

// "#/openai/openai-wallet" is the OpenAI page with that signal open.
export function parseHash(hash) {
  const [, page = '', signalId = null] = hash.toLowerCase().split('/')
  return { page, signalId, player: allPlayers.find((p) => p.id === page) ?? null }
}
