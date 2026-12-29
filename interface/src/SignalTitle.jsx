export default function SignalTitle({ signal }) {
  const { title, before, after } = signal
  return (
    <>
      {title}
      {before && after && (
        <span className="change">
          {before} → {after}
        </span>
      )}
    </>
  )
}
