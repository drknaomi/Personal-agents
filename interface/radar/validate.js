// Checks shared by the local routes: user input first, then the files an update rewrites.

const GROUPS = ['competitor', 'platform']
const DECISIONS = ['Build', 'Watch', 'Ignore']
const TYPES = {
  competitor: ['Release', 'Pricing', 'Hire', 'Voice', 'Messaging', 'Market'],
  platform: ['Release', 'Business', 'Messaging'],
  model: ['Model'],
}
// Pages that are not players.
const RESERVED_IDS = ['others', 'timeline']
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} .&+'-]{0,39}$/u
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

export class InputError extends Error {}

const check = (condition, message) => {
  if (!condition) throw new InputError(message)
}

const isText = (value, max) =>
  typeof value === 'string' && value.trim() !== '' && value.length <= max

const isDay = (value) =>
  ISO_DAY.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value)

export function parseHttpsUrl(value) {
  check(isText(value, 500), 'Enter a URL')
  let url
  try {
    url = new URL(value.trim())
  } catch {
    throw new InputError('Enter a valid URL')
  }
  check(url.protocol === 'https:', 'The URL must start with https://')
  check(!url.username && !url.password, 'The URL must not contain a login')
  check(/\.[a-z][a-z0-9-]*$/i.test(url.hostname), 'Enter a public website')
  return url
}

export function newPlayer(input, players) {
  check(typeof input?.name === 'string', 'Enter a name')
  const name = input.name.trim().replace(/\s+/g, ' ')
  check(NAME.test(name), 'Use up to 40 letters, numbers or . & + \' - in the name')
  const { href: url } = parseHttpsUrl(input.url)
  check(GROUPS.includes(input.group), 'Choose a group')
  check(
    !players.some((p) => p.name.toLowerCase() === name.toLowerCase()),
    `${name} is already in Radar`,
  )
  const base =
    name
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'player'
  const taken = [...RESERVED_IDS, ...players.map((p) => p.id)]
  let id = base
  for (let n = 2; taken.includes(id); n += 1) id = `${base}-${n}`
  return { id, name, group: input.group, url, engines: [], tier: 'other', status: 'pending' }
}

export function withTier(input, players) {
  check(
    players.some((p) => p.id === input?.id),
    'Unknown player',
  )
  check(['main', 'other'].includes(input.tier), 'Unknown menu place')
  return players.map((p) => (p.id === input.id ? { ...p, tier: input.tier } : p))
}

function checkSignal(signal, players, today) {
  const at = `Signal ${signal?.id}`
  check(isText(signal?.id, 80) && /^[a-z0-9-]+$/.test(signal.id), `${at}: invalid id`)
  check(
    players.some((p) => p.name === signal.actor),
    `${at}: unknown actor`,
  )
  check(TYPES[signal.group]?.includes(signal.type), `${at}: invalid group or type`)
  check(isText(signal.title, 80), `${at}: invalid title`)
  check(isText(signal.why, 400), `${at}: invalid why`)
  check(isDay(signal.date) && signal.date <= today, `${at}: invalid date`)
  check(['published', 'seen'].includes(signal.dateType), `${at}: invalid dateType`)
  check(DECISIONS.includes(signal.decision), `${at}: invalid decision`)
  check(typeof signal.verified === 'boolean', `${at}: invalid verified`)
  check(typeof signal.key === 'boolean', `${at}: invalid key`)
  const links = [signal.sourceUrl]
  if (signal.evidence !== undefined) {
    check(Array.isArray(signal.evidence), `${at}: invalid evidence`)
    for (const job of signal.evidence) {
      check(isText(job?.title, 200), `${at}: invalid evidence`)
      links.push(job.url)
    }
    check(['high', 'medium', 'low'].includes(signal.confidence), `${at}: invalid confidence`)
    check(isText(signal.team, 80), `${at}: invalid team`)
  }
  for (const link of links) {
    const { hostname } = parseHttpsUrl(link)
    check(!/(^|\.)linkedin\.com$/.test(hostname), `${at}: LinkedIn is not a source`)
  }
  for (const field of ['before', 'after']) {
    const value = signal[field]
    check(value === undefined || value === null || isText(value, 300), `${at}: invalid ${field}`)
  }
  check(
    signal.beforeDate === undefined || signal.beforeDate === null || isDay(signal.beforeDate),
    `${at}: invalid beforeDate`,
  )
  if (signal.group === 'model') {
    check(isText(signal.model, 60) && isText(signal.impact, 300), `${at}: invalid model or impact`)
  }
}

// `before` and `after` map each data file to its parsed content.
export function checkUpdate(before, after, { today, weekOf }) {
  const players = after['players.json']
  const frozen = (list) => JSON.stringify(list.map((p) => ({ ...p, status: 0, engines: 0 })))
  check(Array.isArray(players), 'players.json is not a list')
  check(frozen(players) === frozen(before['players.json']), 'The update changed the player list')
  for (const player of players) {
    check(['ready', 'pending'].includes(player.status), `${player.id}: invalid status`)
    check(
      Array.isArray(player.engines) && player.engines.every((e) => isText(e, 60)),
      `${player.id}: invalid engines`,
    )
  }

  const signals = after['signals.json']
  check(Array.isArray(signals), 'signals.json is not a list')
  const byId = new Map()
  for (const signal of signals) {
    checkSignal(signal, players, today)
    check(!byId.has(signal.id), `Signal ${signal.id}: duplicate id`)
    byId.set(signal.id, signal)
  }
  const known = new Set()
  for (const old of before['signals.json']) {
    check(byId.get(old.id)?.actor === old.actor, `Signal ${old.id} was removed or renamed`)
    known.add(old.id)
  }
  const newsKey = (s) => [s.actor, s.model, s.title.trim().toLowerCase(), s.date].join('|')
  const seen = new Set(signals.filter((s) => known.has(s.id)).map(newsKey))
  for (const signal of signals.filter((s) => !known.has(s.id))) {
    check(!seen.has(newsKey(signal)), `Signal ${signal.id}: duplicate news`)
    seen.add(newsKey(signal))
  }

  const actors = after['actors.json']
  check(Array.isArray(actors), 'actors.json is not a list')
  check(new Set(actors.map((a) => a?.id)).size === actors.length, 'actors.json: duplicate id')
  for (const actor of actors) {
    const player = players.find((p) => p.id === actor?.id)
    check(player, `Actor ${actor?.id}: unknown player`)
    check(isText(actor.move, 60) && isText(actor.action, 80), `Actor ${actor.id}: invalid text`)
    check(DECISIONS.includes(actor.decision), `Actor ${actor.id}: invalid decision`)
    check(Array.isArray(actor.digest) && actor.digest.length <= 3, `Actor ${actor.id}: digest`)
    for (const line of actor.digest) {
      check(
        isText(line?.text, 80) && byId.get(line.signalId)?.actor === player.name,
        `Actor ${actor.id}: digest line without its own signal`,
      )
    }
  }
  for (const old of before['actors.json']) {
    check(
      actors.some((a) => a.id === old.id),
      `Actor ${old.id} was removed`,
    )
  }

  const reco = after['recommendation.json']
  check(reco?.weekOf === weekOf, 'recommendation.json: wrong week')
  check(
    Array.isArray(reco.focus) &&
      reco.focus.length >= 1 &&
      reco.focus.length <= 2 &&
      reco.focus.every((f) => isText(f, 60)),
    'recommendation.json: invalid focus',
  )
  check(isText(reco.impact, 120), 'recommendation.json: invalid impact')
  check(
    Array.isArray(reco.signalIds) &&
      reco.signalIds.length === reco.focus.length &&
      reco.signalIds.every((id) => byId.has(id)),
    'recommendation.json: each focus needs a signal',
  )
}
