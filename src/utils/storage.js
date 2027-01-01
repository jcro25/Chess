import { GUEST_SESSION_KEY } from './guest.js'

const PROFILES_KEY = 'chess.profiles'
const ACTIVE_PROFILE_KEY = 'chess.active-profile'
const COMPLETED_GAMES_KEY = 'chess.completed-games'

function readArray(storage, key) {
  const storedValue = storage.getItem(key)
  if (storedValue === null) return []

  const value = JSON.parse(storedValue)
  if (!Array.isArray(value)) {
    throw new TypeError(`Stored value for ${key} must be an array`)
  }
  return value
}

export function loadProfiles() {
  return readArray(localStorage, PROFILES_KEY)
}

export function saveProfiles(profiles) {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles))
}

export function getActiveProfileId() {
  return localStorage.getItem(ACTIVE_PROFILE_KEY)
}

export function setActiveProfileId(profileId) {
  localStorage.setItem(ACTIVE_PROFILE_KEY, profileId)
}

export function createProfile({ name, avatar, color }) {
  const displayName = name.trim()
  if (!displayName) {
    throw new RangeError('A profile display name is required')
  }

  const profile = {
    id: crypto.randomUUID(),
    name: displayName,
    avatar,
    color,
    isGuest: false,
    stats: { wins: 0, losses: 0, draws: 0 },
  }
  const profiles = [...loadProfiles(), profile]
  saveProfiles(profiles)
  setActiveProfileId(profile.id)
  return profile
}

export function loadCompletedGames() {
  return readArray(localStorage, COMPLETED_GAMES_KEY)
}

export function recordGameResult({
  gameId,
  player,
  result,
  pgn,
  mode,
  opponent,
}) {
  if (!['win', 'loss', 'draw'].includes(result)) {
    throw new RangeError(`Unsupported game result: ${result}`)
  }

  const games = loadCompletedGames()
  if (games.some((game) => game.id === gameId)) {
    return { player, recorded: false }
  }

  let currentPlayer
  let profiles
  let profileIndex

  if (player.isGuest) {
    const storedGuest = sessionStorage.getItem(GUEST_SESSION_KEY)
    currentPlayer = storedGuest ? JSON.parse(storedGuest) : null
    if (!currentPlayer || currentPlayer.id !== player.id) {
      throw new Error('The guest session for this game is no longer available')
    }
  } else {
    profiles = loadProfiles()
    profileIndex = profiles.findIndex((profile) => profile.id === player.id)
    if (profileIndex === -1) {
      throw new Error(`Saved profile ${player.id} was not found`)
    }
    currentPlayer = profiles[profileIndex]
  }

  const updatedPlayer = {
    ...currentPlayer,
    stats: {
      ...currentPlayer.stats,
      wins: currentPlayer.stats.wins + Number(result === 'win'),
      losses: currentPlayer.stats.losses + Number(result === 'loss'),
      draws: currentPlayer.stats.draws + Number(result === 'draw'),
    },
  }

  if (player.isGuest) {
    sessionStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(updatedPlayer))
  } else {
    profiles[profileIndex] = updatedPlayer
    saveProfiles(profiles)
  }

  games.push({
    id: gameId,
    playerId: player.id,
    playerName: player.name,
    result,
    pgn,
    mode,
    opponent,
    playedAt: new Date().toISOString(),
  })
  localStorage.setItem(COMPLETED_GAMES_KEY, JSON.stringify(games))

  return { player: updatedPlayer, recorded: true }
}