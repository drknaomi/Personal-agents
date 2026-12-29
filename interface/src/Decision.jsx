export default function Decision({ value }) {
  return <span className={`decision ${value.toLowerCase()}`}>{value}</span>
}
