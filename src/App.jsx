import { useCallback, useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import AuthForm from './components/AuthForm.jsx'
import ChessBoard from './components/ChessBoard.jsx'
import PlayerProfile from './components/PlayerProfile.jsx'
import ProfileForm from './components/ProfileForm.jsx'
import ProfileSwitcher from './components/ProfileSwitcher.jsx'
import { isSupabaseConfigured, supabase } from './lib/supabase.js'
import { createGuest } from './utils/guest.js'
import {
  loadCloudGames,
  loadCloudProfile,
  recordCloudGame,
} from './utils/cloudStorage.js'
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
  const [showAuthForm, setShowAuthForm] = useState(false)
  const [game, setGame] = useState(() => new Chess())
  const [gameMode, setGameMode] = useState('bot')
  const [playerColor, setPlayerColor] = useState('w')
  const [nextMode, setNextMode] = useState('bot')
  const [nextColor, setNextColor] = useState('w')
  const [selectedSquare, setSelectedSquare] = useState(null)
  const [completedGame, setCompletedGame] = useState(null)
  const [recentGames, setRecentGames] = useState(() => loadCompletedGames())
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [authError, setAuthError] = useState('')
  const [loadedAccountId, setLoadedAccountId] = useState(null)
  const [accountError, setAccountError] = useState(null)
  const [persistenceError, setPersistenceError] = useState('')
  const [pendingSave, setPendingSave] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const gamePlayer = useRef(player)
  const gameId = useRef(crypto.randomUUID())
  const recordedGameId = useRef(null)
  const savingGameId = useRef(null)
  const hadCloudSession = useRef(false)

  useEffect(() => {
    if (!supabase) return undefined

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (active) {
          setSession(nextSession)
          setAuthError('')
        }
      },
    )

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setAuthError(error.message)
      else setSession(data.session)
      setAuthReady(true)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session || !supabase) {
      if (hadCloudSession.current) {
        hadCloudSession.current = false
        const localProfiles = loadProfiles()
        const localPlayer =
          localProfiles.find((profile) => profile.id === getActiveProfileId()) ??
          createGuest()
        setProfiles(localProfiles)
        setPlayer(localPlayer)
        gamePlayer.current = localPlayer
        setRecentGames(loadCompletedGames())
      }
      return undefined
    }

    hadCloudSession.current = true
    let active = true

    async function loadAccount() {
      try {
        const profile = await loadCloudProfile(supabase, session.user)
        const cloudPlayer = {
          id: profile.id,
          name: profile.display_name,
          avatar: profile.avatar,
          color: profile.color,
          isGuest: false,
          isCloudUser: true,
          stats: {
            wins: profile.wins,
            losses: profile.losses,
            draws: profile.draws,
          },
        }
        const games = await loadCloudGames(
          supabase,
          session.user.id,
          profile.display_name,
        )

        if (!active) return
        setPlayer(cloudPlayer)
        gamePlayer.current = cloudPlayer
        setRecentGames(games)
        setLoadedAccountId(session.user.id)
        setAccountError(null)
        setShowAuthForm(false)
      } catch (error) {
        if (active) {
          setAccountError({ userId: session.user.id, message: error.message })
        }
      }
    }

    void loadAccount()
    return () => {
      active = false
    }
  }, [session])

  const legalMoves = selectedSquare
    ? game.moves({ square: selectedSquare, verbose: true })
    : []
  const gameFinished = game.isGameOver() || completedGame !== null
  const accountErrorMessage =
    accountError && session && accountError.userId === session.user.id
      ? accountError.message
      : ''
  const accountLoading = Boolean(
    session &&
    (!player.isCloudUser || loadedAccountId !== session.user.id) &&
    !accountErrorMessage,
  )
  const canPlay =
    authReady &&
    !accountLoading &&
    (!session || player.isCloudUser) &&
    !pendingSave &&
    !isSaving

  const saveResult = useCallback(async (result, pgn, manual = false) => {
    const currentGameId = gameId.current
    if (
      recordedGameId.current === currentGameId ||
      savingGameId.current === currentGameId
    ) {
      return
    }

    savingGameId.current = currentGameId
    setPersistenceError('')
    setCompletedGame({ result, pgn, manual })
    setPendingSave({ result, pgn, manual })
    setIsSaving(true)

    try {
      if (session && supabase) {
        const profile = await recordCloudGame(supabase, {
          gameId: currentGameId,
          result,
          pgn,
          mode: gameMode,
          opponent: gameMode === 'bot' ? 'Chess Bot' : 'Friend',
        })
        const cloudPlayer = {
          id: profile.id,
          name: profile.display_name,
          avatar: profile.avatar,
          color: profile.color,
          isGuest: false,
          isCloudUser: true,
          stats: {
            wins: profile.wins,
            losses: profile.losses,
            draws: profile.draws,
          },
        }
        if (player.id === cloudPlayer.id) setPlayer(cloudPlayer)
        gamePlayer.current = cloudPlayer
        setRecentGames(
          await loadCloudGames(supabase, profile.id, profile.display_name),
        )
      } else {
        const saved = recordGameResult({
          gameId: currentGameId,
          player: gamePlayer.current,
          result,
          pgn,
          mode: gameMode,
          opponent: gameMode === 'bot' ? 'Chess Bot' : 'Friend',
        })
        if (player.id === saved.player.id) setPlayer(saved.player)
        gamePlayer.current = saved.player
        setProfiles(loadProfiles())
        setRecentGames(loadCompletedGames())
      }

      recordedGameId.current = currentGameId
      setPendingSave(null)
    } catch (error) {
      setPersistenceError(error.message)
    } finally {
      savingGameId.current = null
      setIsSaving(false)
    }
  }, [gameMode, player.id, session])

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

  async function handleAuthSubmit({
    mode,
    email,
    password,
    name,
    avatar,
    color,
  }) {
    if (!supabase) {
      throw new Error('Supabase is not configured. Check the local environment file.')
    }

    if (mode === 'sign-up') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: name,
            avatar,
            color,
          },
          emailRedirectTo: window.location.origin,
        },
      })
      if (error) throw error
      if (!data.session) {
        return { message: 'Check your email to confirm your account, then log in.' }
      }
      return { message: 'Account created.' }
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return { message: 'Logged in.' }
  }

  async function handleLogout() {
    if (!supabase) {
      setAuthError('Supabase is not configured.')
      return
    }

    const { error } = await supabase.auth.signOut()
    if (error) setAuthError(error.message)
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
    if (!canPlay) return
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
    if (
      !canPlay ||
      gameFinished ||
      (gameMode === 'bot' && game.turn() !== playerColor)
    ) {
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
          session={session}
          authReady={authReady}
          authConfigured={isSupabaseConfigured}
          onSwitch={switchProfile}
          onNewProfile={() => setShowProfileForm(true)}
          onLogin={() => setShowAuthForm(true)}
          onLogout={handleLogout}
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

      {authError && <p className="account-alert" role="alert">{authError}</p>}
      {accountLoading && (
        <p className="account-alert" role="status">Loading your cloud profile and games…</p>
      )}
      {accountErrorMessage && (
        <p className="account-alert" role="alert">{accountErrorMessage}</p>
      )}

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
            <button
              className="button button-primary"
              onClick={startNewGame}
              disabled={!canPlay}
            >
              New game
            </button>
            <button
              className="button button-secondary"
              onClick={() => finishByAgreement('loss')}
              disabled={!canPlay || gameFinished}
            >
              {isSaving ? 'Saving…' : 'Resign'}
            </button>
            {gameMode === 'friend' && (
              <button
                className="button button-secondary"
                onClick={() => finishByAgreement('draw')}
                disabled={!canPlay || gameFinished}
              >
                Agree draw
              </button>
            )}
          </div>
          {persistenceError && (
            <p className="account-alert" role="alert">
              Could not save the game: {persistenceError}
              {pendingSave && (
                <button
                  className="button button-small"
                  type="button"
                  onClick={() => saveResult(
                    pendingSave.result,
                    pendingSave.pgn,
                    pendingSave.manual,
                  )}
                >
                  Retry save
                </button>
              )}
            </p>
          )}
        </div>

        <aside className="side-panel">
          <section className="panel-card">
            <h2>Game settings</h2>
            <label className="field-label" htmlFor="game-mode">Opponent</label>
            <select
              id="game-mode"
              className="field-control"
              value={nextMode}
              disabled={!canPlay}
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
              disabled={!canPlay}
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
      {showAuthForm && (
        <AuthForm
          onCancel={() => setShowAuthForm(false)}
          onSubmit={handleAuthSubmit}
        />
      )}
    </main>
  )
}

export default App
