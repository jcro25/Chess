function ProfileSwitcher({
  player,
  profiles,
  session,
  authReady,
  authConfigured,
  onSwitch,
  onNewProfile,
  onLogin,
  onLogout,
}) {
  if (session) {
    return (
      <div className="profile-controls">
        <span className="account-email">{session.user.email}</span>
        <button className="button button-small" onClick={onLogout} type="button">
          Log out
        </button>
      </div>
    )
  }

  return (
    <div className="profile-controls">
      <label className="visually-hidden" htmlFor="active-profile">
        Active profile
      </label>
      <select
        id="active-profile"
        className="profile-select"
        value={player.isGuest ? 'guest' : player.id}
        onChange={(event) => onSwitch(event.target.value)}
      >
        <option value="guest">Guest session</option>
        {profiles.map((profile) => (
          <option value={profile.id} key={profile.id}>
            {profile.name}
          </option>
        ))}
      </select>
      <button className="button button-small" onClick={onNewProfile} type="button">
        New profile
      </button>
      <button
        className="button button-small"
        onClick={onLogin}
        type="button"
        disabled={!authReady || !authConfigured}
        title={!authConfigured ? 'Supabase environment values are missing' : undefined}
      >
        {authReady ? 'Log in' : 'Checking…'}
      </button>
    </div>
  )
}

export default ProfileSwitcher