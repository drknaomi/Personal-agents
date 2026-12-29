import AddPlayer from './AddPlayer.jsx'
import SignalList from './SignalList.jsx'
import TierButton from './TierButton.jsx'
import { MarkAllRead } from './Unread.jsx'
import { GROUPS, playerHref, playersIn, signalsFor } from './lib.js'

const MAX_NEWS = 3

function OtherPlayer({ player }) {
  return (
    <article className="other">
      <header>
        <h3>
          <a href={playerHref(player)}>{player.name}</a>
        </h3>
        {player.status === 'pending' && <span className="unverified">Pending</span>}
        <div className="actions">
          <TierButton player={player} />
        </div>
      </header>
      <SignalList signals={signalsFor(player).slice(0, MAX_NEWS)} />
    </article>
  )
}

export default function Others() {
  const groups = GROUPS.map(({ group, title }) => ({ title, players: playersIn('other', group) }))

  return (
    <>
      <div className="page-head">
        <h1>Others</h1>
        <div className="actions">
          <MarkAllRead signals={groups.flatMap((g) => g.players.flatMap(signalsFor))} />
        </div>
      </div>
      <AddPlayer />
      {groups.map(({ title, players }) => (
        <section key={title} className="section">
          <h2>{title}</h2>
          {players.length > 0 ? (
            <div className="cards">
              {players.map((player) => (
                <OtherPlayer key={player.id} player={player} />
              ))}
            </div>
          ) : (
            <p className="empty">No players yet</p>
          )}
        </section>
      ))}
    </>
  )
}
