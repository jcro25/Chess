function ProfileSwitcher({ player, profiles, onSwitch, onNewProfile }) {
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
    </div>
  )
}

export default ProfileSwitcher