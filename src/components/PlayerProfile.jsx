function PlayerProfile({ player }) {
  const { wins = 0, losses = 0, draws = 0 } = player.stats ?? {}

  return (
    <section className="player-card" aria-label="Active player profile">
      <div
        className="player-avatar"
        style={{ '--avatar-color': player.color ?? '#5b7553' }}
        aria-hidden="true"
      >
        {player.avatar ?? '♟'}
      </div>
      <div className="player-details">
        <p className="eyebrow">PLAYING AS</p>
        <h2>{player.name}</h2>
        <p className="player-record">
          <span>{wins}W</span>
          <span>{losses}L</span>
          <span>{draws}D</span>
        </p>
      </div>
    </section>
  )
}

export default PlayerProfile