import { useState } from 'react'

const AVATARS = ['♟', '♞', '♜', '🦊', '🐼', '🐉']
const COLORS = ['#5b7553', '#b7791f', '#3b82f6', '#a855f7', '#ef4444', '#0f766e']

function ProfileForm({ onCancel, onSubmit }) {
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[0])
  const [color, setColor] = useState(COLORS[0])
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Enter a display name to create your profile.')
      return
    }

    onSubmit({ name: trimmedName, avatar, color })
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-form-title"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">LOCAL PROFILE</p>
            <h2 id="profile-form-title">Create a player</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onCancel}
            aria-label="Close profile form"
          >
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="profile-name">Display name</label>
          <input
            id="profile-name"
            className="field-control"
            value={name}
            maxLength={24}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
            autoFocus
          />
          <fieldset className="choice-group">
            <legend className="field-label">Choose an avatar</legend>
            <div className="avatar-options">
              {AVATARS.map((choice) => (
                <button
                  className={`avatar-choice ${avatar === choice ? 'is-chosen' : ''}`}
                  type="button"
                  key={choice}
                  aria-label={`Choose avatar ${choice}`}
                  aria-pressed={avatar === choice}
                  onClick={() => setAvatar(choice)}
                >
                  {choice}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="choice-group">
            <legend className="field-label">Profile color</legend>
            <div className="color-options">
              {COLORS.map((choice) => (
                <button
                  className={`color-choice ${color === choice ? 'is-chosen' : ''}`}
                  type="button"
                  key={choice}
                  aria-label={`Choose color ${choice}`}
                  aria-pressed={color === choice}
                  style={{ '--choice-color': choice }}
                  onClick={() => setColor(choice)}
                />
              ))}
            </div>
          </fieldset>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="button button-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="button button-primary" type="submit">
              Create profile
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ProfileForm