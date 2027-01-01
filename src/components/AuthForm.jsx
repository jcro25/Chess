import { useState } from 'react'
import { AVATARS, COLORS } from '../constants/profileOptions.js'

function AuthForm({ onCancel, onSubmit }) {
  const [mode, setMode] = useState('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(AVATARS[0])
  const [color, setColor] = useState(COLORS[0])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)

    try {
      const response = await onSubmit({
        mode,
        email: email.trim(),
        password,
        name: name.trim(),
        avatar,
        color,
      })
      if (response?.message) setNotice(response.message)
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
    setNotice('')
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="profile-modal auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-form-title"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">SUPABASE ACCOUNT</p>
            <h2 id="auth-form-title">
              {mode === 'sign-in' ? 'Welcome back' : 'Create your account'}
            </h2>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onCancel}
            aria-label="Close login form"
          >
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          {mode === 'sign-up' && (
            <>
              <label className="field-label" htmlFor="account-name">Display name</label>
              <input
                id="account-name"
                className="field-control"
                value={name}
                maxLength={24}
                onChange={(event) => setName(event.target.value)}
                required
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
            </>
          )}
          <label className="field-label" htmlFor="account-email">Email</label>
          <input
            id="account-email"
            className="field-control"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label className="field-label" htmlFor="account-password">Password</label>
          <input
            id="account-password"
            className="field-control"
            type="password"
            autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
            minLength={mode === 'sign-up' ? 8 : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-notice" role="status">{notice}</p>}
          <div className="modal-actions auth-actions">
            <button className="button button-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="button button-primary" type="submit" disabled={submitting}>
              {submitting
                ? 'Please wait…'
                : mode === 'sign-in'
                  ? 'Log in'
                  : 'Create account'}
            </button>
          </div>
        </form>
        <p className="auth-toggle">
          {mode === 'sign-in' ? 'New to Open Chess?' : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => changeMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
          >
            {mode === 'sign-in' ? 'Create an account' : 'Log in'}
          </button>
        </p>
      </section>
    </div>
  )
}

export default AuthForm
