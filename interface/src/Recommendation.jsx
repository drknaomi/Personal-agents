import { useEffect, useState } from 'react'
import recommendation from './data/recommendation.json'
import { currentWeek, formatDay, signalById, signalHref } from './lib.js'

const PLAYED_KEY = 'radar:recommendation-played'
const CHARACTER_MS = 28

let playedInMemory = false

function shouldPlay() {
  if (playedInMemory || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try {
    return sessionStorage.getItem(PLAYED_KEY) === null
  } catch {
    return true
  }
}

function rememberPlayed() {
  playedInMemory = true
  try {
    sessionStorage.setItem(PLAYED_KEY, '1')
  } catch {
    // Storage is blocked: it plays again after a reload.
  }
}

const { weekOf, focus, impact, signalIds } = recommendation

const topics = focus
  .slice(0, 2)
  .map((text, index) => ({ text, signal: signalById(signalIds[index]) }))
  .filter((topic) => topic.signal)

const opening = () =>
  weekOf === currentWeek() ? 'This week, focus on ' : `Week of ${formatDay(weekOf)}: focus on `

// Each part knows where it starts, so typing runs across both lines.
function linesOf() {
  let start = 0
  const place = (part) => {
    const placed = { ...part, start }
    start += part.text.length
    return placed
  }
  const lines = [
    [
      { text: opening() },
      ...topics.flatMap(({ text, signal }, index) => [
        ...(index > 0 ? [{ text: ' and ' }] : []),
        { text, href: signalHref(signal) },
      ]),
      { text: '.' },
    ],
    [{ text: `This could impact ${impact}.` }],
  ].map((parts) => parts.map(place))
  return { lines, total: start }
}

// The full text is always in the page. Characters still to type are only transparent.
function Typed({ text, count }) {
  if (count >= text.length) return text
  return (
    <>
      {text.slice(0, Math.max(count, 0))}
      <span className="untyped">{text.slice(Math.max(count, 0))}</span>
    </>
  )
}

export default function Recommendation() {
  const { lines, total } = linesOf()
  const [typed, setTyped] = useState(() => (shouldPlay() ? 0 : total))

  useEffect(() => {
    if (typed >= total) return undefined
    rememberPlayed()
    const timer = setTimeout(() => setTyped(typed + 1), CHARACTER_MS)
    return () => clearTimeout(timer)
  }, [typed, total])

  if (topics.length === 0) return null

  return (
    <section className="reco" aria-label="Recommendation">
      {lines.map((parts) => (
        <p key={parts[0].text}>
          {parts.map((part) => {
            const content = <Typed text={part.text} count={typed - part.start} />
            return part.href ? (
              <a key={part.text} href={part.href}>
                {content}
              </a>
            ) : (
              <span key={part.text}>{content}</span>
            )
          })}
        </p>
      ))}
    </section>
  )
}
