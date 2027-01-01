import { useCallback, useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import ChessBoard from './components/ChessBoard.jsx'
import PlayerProfile from './components/PlayerProfile.jsx'
import ProfileForm from './components/ProfileForm.jsx'
import ProfileSwitcher from './components/ProfileSwitcher.jsx'
import { createGuest } from './utils/guest.js'
import {
  createProfile,
  getActiveProfileId,
  loadCompletedGames,
  loadProfiles,
  recordGameResult,
  setActiveProfileId,
} from './utils/storage.js'
import './App.css'

function initialPlayer() {
  const guest = createGuest()
  const profiles = loadProfiles()
  const activeProfile = profiles.find(
    (profile) => profile.id === getActiveProfileId(),
  )
  return activeProfile ?? guest
}

function copyGame(game) {
  const copy = new Chess()
  if (game.history().length > 0) {
    copy.loadPgn(game.pgn())
  }
  return copy
}

function gamePgnWithResult(game, result, playerColor) {
  const score =
    result === 'draw'
      ? '1/2-1/2'
      : result === 'win'
        ? playerColor === 'w' ? '1-0' : '0-1'
        : playerColor === 'w' ? '0-1' : '1-0'

  return game.pgn()
    .replace(/\[Result "[^"]*"\]/, `[Result "${score}"]`)
    .replace(/\*\s*$/, score)
}

function App() {
  const [profiles, setProfiles] = useState(() => loadProfiles())
  const [player, setPlayer] = useState(initialPlayer)
  const [showProfileForm, setShowProfileForm] = useState(false)
  const [game, setGame] = useState(() => new Chess())
  const [gameMode, setGameMode] = useState('bot')
  const [playerColor, setPlayerColor] = useState('w')
  const [nextMode, setNextMode] = useState('bot')
  const [nextColor, setNextColor] = useState('w')
  const [selectedSquare, setSelectedSquare] = useState(null)
  const [completedGame, setCompletedGame] = useState(null)
  const [recentGames, setRecentGames] = useState(() => loadCompletedGames())
  const gamePlayer = useRef(player)
  const gameId = useRef(crypto.randomUUID())
  const recordedGameId = useRef(null)

  const legalMoves = selectedSquare
    ? game.moves({ square: selectedSquare, verbose: true })
    : []
  const gameFinished = game.isGameOver() || completedGame !== null

  const saveResult = useCallback((result, pgn, manual = false) => {
    if (recordedGameId.current === gameId.current) return
    recordedGameId.current = gameId.current

    const saved = recordGameResult({
      gameId: gameId.current,
      player: gamePlayer.current,
      result,
      pgn,
      mode: gameMode,
      opponent: gameMode === 'bot' ? 'Chess Bot' : 'Friend',
    })
    if (player.id === saved.player.id) setPlayer(saved.player)
    setProfiles(loadProfiles())
    setRecentGames(loadCompletedGames())
    setCompletedGame({ result, pgn, manual })
  }, [gameMode, player.id])

  useEffect(() => {
    if (!game.isGameOver() || recordedGameId.current === gameId.current) return

    const result = game.isDraw()
      ? 'draw'
      : game.turn() === playerColor
        ? 'loss'
        : 'win'
    saveResult(result, gamePgnWithResult(game, result, playerColor))
  }, [game, playerColor, saveResult])

  useEffect(() => {
    if (
      gameMode !== 'bot' ||
      game.isGameOver() ||
      completedGame ||
      game.turn() === playerColor
    ) {
      return undefined
    }

    const timeout = window.setTimeout(() => {
      const moves = game.moves({ verbose: true })
      if (moves.length === 0) return

      const nextGame = copyGame(game)
      const move = moves[Math.floor(Math.random() * moves.length)]
      nextGame.move({ from: move.from, to: move.to, promotion: 'q' })
      setGame(nextGame)
      setSelectedSquare(null)
    }, 450)

    return () => window.clearTimeout(timeout)
  }, [completedGame, game, gameMode, playerColor])

  function switchProfile(profileId) {
    const nextPlayer =
      profileId === 'guest'
        ? createGuest()
        : profiles.find((profile) => profile.id === profileId)

    if (!nextPlayer) {
      throw new Error(`Profile ${profileId} was not found`)
    }

    setActiveProfileId(profileId)
    setPlayer(nextPlayer)
    gamePlayer.current = nextPlayer
  }

  function handleCreateProfile(details) {
    const profile = createProfile(details)
    setProfiles(loadProfiles())
    setActiveProfileId(profile.id)
    setPlayer(profile)
    gamePlayer.current = profile
    setShowProfileForm(false)
  }

  function startNewGame() {
    setGame(new Chess())
    setGameMode(nextMode)
    setPlayerColor(nextColor)
    gamePlayer.current = player
    gameId.current = crypto.randomUUID()
    recordedGameId.current = null
    setCompletedGame(null)
    setSelectedSquare(null)
  }

  function handleSquareClick(square) {
    if (gameFinished || (gameMode === 'bot' && game.turn() !== playerColor)) {
      return
    }

    if (selectedSquare && legalMoves.some((move) => move.to === square)) {
      const nextGame = copyGame(game)
      nextGame.move({ from: selectedSquare, to: square, promotion: 'q' })
      setGame(nextGame)
      setSelectedSquare(null)
      return
    }

    const piece = game.get(square)
    if (piece && piece.color === game.turn()) {
      setSelectedSquare(square)
    } else {
      setSelectedSquare(null)
    }
  }

  function finishByAgreement(result) {
    if (gameFinished) return

    saveResult(result, gamePgnWithResult(game, result, playerColor), true)
  }

  const status = completedGame
    ? !completedGame.manual
      ? game.isCheckmate()
        ? `Checkmate. ${game.turn() === 'w' ? 'White' : 'Black'} is checkmated.`
        : 'Draw.'
      : completedGame.result === 'draw'
      ? 'Draw agreed.'
      : 'You resigned.'
    : game.isCheckmate()
      ? `Checkmate. ${game.turn() === 'w' ? 'White' : 'Black'} is checkmated.`
      : game.isStalemate()
        ? 'Draw by stalemate.'
        : game.isDraw()
          ? 'Draw.'
          : `${game.turn() === 'w' ? 'White' : 'Black'} to move${game.isCheck() ? ' — check' : ''}.`

  const resultLabel = (result) =>
    result === 'win' ? 'Win' : result === 'loss' ? 'Loss' : 'Draw'

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Open Chess home">
          <span className="brand-mark" aria-hidden="true">♞</span>
          <span>Open Chess</span>
        </a>
        <ProfileSwitcher
          player={player}
          profiles={profiles}
          onSwitch={switchProfile}
          onNewProfile={() => setShowProfileForm(true)}
        />
      </header>

      <section className="page-heading">
        <div>
          <p className="eyebrow">PLAY A GAME</p>
          <h1>Chess, your way.</h1>
          <p className="subtitle">Play a friend locally or challenge the bot.</p>
        </div>
        <PlayerProfile player={player} />
      </section>

      <section className="play-layout" aria-label="Chess game">
        <div className="board-panel">
          <div className="board-heading">
            <div>
              <p className="eyebrow">CURRENT GAME</p>
              <h2>{gameMode === 'bot' ? 'Vs. Chess Bot' : 'Local two-player'}</h2>
            </div>
            <span className={`game-status ${gameFinished ? 'is-finished' : ''}`} role="status">
              {status}
            </span>
          </div>
          <ChessBoard
            game={game}
            orientation={playerColor}
            selectedSquare={selectedSquare}
            legalMoves={legalMoves}
            onSquareClick={handleSquareClick}
          />
          <div className="game-actions">
            <button className="button button-primary" onClick={startNewGame}>
              New game
            </button>
            <button
              className="button button-secondary"
              onClick={() => finishByAgreement('loss')}
              disabled={gameFinished}
            >
              Resign
            </button>
            {gameMode === 'friend' && (
              <button
                className="button button-secondary"
                onClick={() => finishByAgreement('draw')}
                disabled={gameFinished}
              >
                Agree draw
              </button>
            )}
          </div>
        </div>

        <aside className="side-panel">
          <section className="panel-card">
            <h2>Game settings</h2>
            <label className="field-label" htmlFor="game-mode">Opponent</label>
            <select
              id="game-mode"
              className="field-control"
              value={nextMode}
              onChange={(event) => setNextMode(event.target.value)}
            >
              <option value="bot">Chess Bot</option>
              <option value="friend">Friend on this device</option>
            </select>
            <label className="field-label" htmlFor="player-color">Play as</label>
            <select
              id="player-color"
              className="field-control"
              value={nextColor}
              onChange={(event) => setNextColor(event.target.value)}
            >
              <option value="w">White</option>
              <option value="b">Black</option>
            </select>
            <p className="settings-hint">Settings apply when you start a new game.</p>
          </section>

          <section className="panel-card history-card">
            <h2>Recent games</h2>
            {recentGames.length === 0 ? (
              <p className="empty-state">Completed games and PGNs will show here.</p>
            ) : (
              <ul className="game-history">
                {recentGames.slice(-5).reverse().map((savedGame) => (
                  <li key={savedGame.id}>
                    <div className="history-row">
                      <strong>{savedGame.playerName}</strong>
                      <span className={`result-tag result-${savedGame.result}`}>
                        {resultLabel(savedGame.result)}
                      </span>
                    </div>
                    <p>{savedGame.opponent} · {new Date(savedGame.playedAt).toLocaleDateString()}</p>
                    <details>
                      <summary>View PGN</summary>
                      <pre>{savedGame.pgn || '(No moves were played.)'}</pre>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </section>

      {showProfileForm && (
        <ProfileForm
          onCancel={() => setShowProfileForm(false)}
          onSubmit={handleCreateProfile}
        />
      )}
    </main>
  )
}

export default App
