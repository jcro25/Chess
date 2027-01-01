import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadCloudProfile, recordCloudGame } from './cloudStorage.js'

test('creates a cloud profile from authenticated user metadata', async () => {
  let insertedProfile
  const expectedProfile = {
    id: 'user-1',
    display_name: 'Riley',
    avatar: '♞',
    color: '#3b82f6',
    wins: 0,
    losses: 0,
    draws: 0,
  }
  const client = {
    from: () => ({
      select() {
        return this
      },
      eq() {
        return this
      },
      async maybeSingle() {
        return { data: null, error: null }
      },
      insert(profile) {
        insertedProfile = profile
        return {
          select() {
            return this
          },
          async single() {
            return { data: expectedProfile, error: null }
          },
        }
      },
    }),
  }

  const profile = await loadCloudProfile(client, {
    id: 'user-1',
    email: 'riley@example.test',
    user_metadata: {
      display_name: 'Riley',
      avatar: '♞',
      color: '#3b82f6',
    },
  })

  assert.deepEqual(insertedProfile, {
    id: 'user-1',
    display_name: 'Riley',
    avatar: '♞',
    color: '#3b82f6',
  })
  assert.equal(profile.id, 'user-1')
})

test('records cloud games through the atomic database function', async () => {
  let call
  const expectedProfile = { id: 'user-1', wins: 1, losses: 0, draws: 0 }
  const client = {
    async rpc(name, args) {
      call = { name, args }
      return { data: expectedProfile, error: null }
    },
  }

  const profile = await recordCloudGame(client, {
    gameId: 'game-1',
    result: 'win',
    mode: 'bot',
    opponent: 'Chess Bot',
    pgn: '1. e4 1-0',
  })

  assert.deepEqual(call, {
    name: 'record_chess_game',
    args: {
      p_game_id: 'game-1',
      p_result: 'win',
      p_mode: 'bot',
      p_opponent: 'Chess Bot',
      p_pgn: '1. e4 1-0',
    },
  })
  assert.equal(profile.wins, 1)
})
