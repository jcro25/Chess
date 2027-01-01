import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { createGuest, GUEST_SESSION_KEY } from './guest.js'
import {
  createProfile,
  loadCompletedGames,
  loadProfiles,
  recordGameResult,
} from './storage.js'

class MemoryStorage {
  values = new Map()

  getItem(key) {
    return this.values.get(key) ?? null
  }

  setItem(key, value) {
    this.values.set(key, String(value))
  }
}

beforeEach(() => {
  globalThis.localStorage = new MemoryStorage()
  globalThis.sessionStorage = new MemoryStorage()
})

test('creates a session-only guest with a four-digit display name', () => {
  const guest = createGuest()
  const returningGuest = createGuest()

  assert.match(guest.name, /^Guest-\d{4}$/)
  assert.equal(guest.id, returningGuest.id)
  assert.equal(guest.stats.wins, 0)
  assert.equal(localStorage.getItem('guest'), null)
  assert.ok(sessionStorage.getItem('guest'))
})

test('persists profile details, game results, and PGN exactly once', () => {
  const profile = createProfile({
    name: '  Casey  ',
    avatar: '♞',
    color: '#3b82f6',
  })
  const game = {
    gameId: 'game-1',
    player: profile,
    result: 'win',
    pgn: '1. e4 e5 1-0',
    mode: 'bot',
    opponent: 'Chess Bot',
  }

  const saved = recordGameResult(game)
  const duplicate = recordGameResult(game)
  recordGameResult({ ...game, gameId: 'game-2', result: 'loss' })
  recordGameResult({ ...game, gameId: 'game-3', result: 'draw' })

  assert.equal(saved.player.name, 'Casey')
  assert.deepEqual(saved.player.stats, { wins: 1, losses: 0, draws: 0 })
  assert.equal(duplicate.recorded, false)
  assert.deepEqual(loadProfiles()[0].stats, { wins: 1, losses: 1, draws: 1 })
  assert.equal(loadCompletedGames()[0].pgn, game.pgn)
  assert.equal(loadCompletedGames().length, 3)
})

test('updates guest records in session storage for each result', () => {
  let guest = createGuest()
  const outcomes = ['win', 'loss', 'draw']

  outcomes.forEach((result, index) => {
    recordGameResult({
      gameId: `guest-game-${index}`,
      player: guest,
      result,
      pgn: `game ${index}`,
      mode: 'friend',
      opponent: 'Friend',
    })
    guest = createGuest()
  })

  assert.deepEqual(guest.stats, { wins: 1, losses: 1, draws: 1 })
  assert.equal(localStorage.getItem(GUEST_SESSION_KEY), null)
  assert.equal(JSON.parse(sessionStorage.getItem(GUEST_SESSION_KEY)).id, guest.id)
})
