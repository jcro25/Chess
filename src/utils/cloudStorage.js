export async function loadCloudProfile(client, user) {
  const { data: existingProfile, error: lookupError } = await client
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (lookupError) throw lookupError
  if (existingProfile) return existingProfile

  const metadata = user.user_metadata ?? {}
  const profile = {
    id: user.id,
    display_name:
      metadata.display_name ?? user.email?.split('@')[0] ?? 'Chess Player',
    avatar: metadata.avatar ?? '♟',
    color: metadata.color ?? '#5b7553',
  }
  const { data: createdProfile, error: createError } = await client
    .from('profiles')
    .insert(profile)
    .select()
    .single()

  if (!createError) return createdProfile
  if (createError.code !== '23505') throw createError

  const { data: racedProfile, error: raceError } = await client
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (raceError) throw raceError
  return racedProfile
}

export async function loadCloudGames(client, userId, playerName) {
  const { data, error } = await client
    .from('games')
    .select('id, result, mode, opponent, pgn, played_at')
    .eq('player_id', userId)
    .order('played_at', { ascending: false })
    .limit(5)

  if (error) throw error

  return data.map((game) => ({
    ...game,
    playerName,
    playedAt: game.played_at,
  }))
}

export async function recordCloudGame(client, game) {
  const { data, error } = await client.rpc('record_chess_game', {
    p_game_id: game.gameId,
    p_result: game.result,
    p_mode: game.mode,
    p_opponent: game.opponent,
    p_pgn: game.pgn,
  })

  if (error) throw error
  if (!data || typeof data !== 'object') {
    throw new Error('Supabase returned no updated profile after recording the game')
  }
  return data
}
