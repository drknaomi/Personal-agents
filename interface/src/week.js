// Calendar days in Paris, as ISO strings, so weeks never depend on the visitor's time zone.
const parisDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' })

export const todayInParis = (now = new Date()) => parisDay.format(now)

export function mondayOf(day) {
  const date = new Date(day)
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
  return date.toISOString().slice(0, 10)
}
