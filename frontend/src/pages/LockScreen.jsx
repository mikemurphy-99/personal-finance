import { useState, useEffect } from 'react'
import { useAuth } from '../lib/auth'

export default function LockScreen() {
  const { status, setup, login, authenticateFaceId } = useAuth()
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [triedBio, setTriedBio] = useState(false)

  const isSetup = status && !status.hasPin
  const hasBio = !isSetup && status?.hasWebAuthn

  // Auto-prompt biometric on load if registered
  useEffect(() => {
    if (hasBio && !triedBio) {
      setTriedBio(true)
      handleFaceId()
    }
  }, [hasBio])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isSetup) {
        if (pin !== confirm) throw new Error('PINs do not match')
        if (pin.length < 4) throw new Error('PIN must be at least 4 digits')
        await setup(pin)
      } else {
        await login(pin)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleFaceId = async () => {
    setError('')
    setBusy(true)
    try {
      await authenticateFaceId()
    } catch (err) {
      // User cancelled or failed — stay on PIN screen
      if (err.name !== 'NotAllowedError') {
        setError(err.message || 'Biometric failed')
      }
    } finally {
      setBusy(false)
    }
  }

  const bioLabel = /iPhone|iPad/.test(navigator.userAgent) ? 'Face ID' : 'Touch ID'

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-950 px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4">
            $
          </div>
          <h1 className="text-2xl font-semibold">{isSetup ? 'Set a PIN' : 'Unlock Finance'}</h1>
          <p className="text-surface-400 text-sm mt-1">
            {isSetup ? 'Create a PIN to secure the app' : hasBio ? `Use ${bioLabel} or enter your PIN` : 'Enter your PIN'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className="input text-center text-lg tracking-widest"
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="PIN"
            value={pin}
            onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
            autoFocus={!hasBio}
            autoComplete="off"
            required
          />
          {isSetup && (
            <input
              className="input text-center text-lg tracking-widest"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Confirm PIN"
              value={confirm}
              onChange={e => setConfirm(e.target.value.replace(/\D/g, ''))}
              autoComplete="off"
              required
            />
          )}
          {error && <div className="text-red-400 text-sm text-center">{error}</div>}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {isSetup ? 'Set PIN' : 'Unlock'}
          </button>
        </form>

        {hasBio && (
          <button onClick={handleFaceId} className="btn-secondary w-full" disabled={busy}>
            Unlock with {bioLabel}
          </button>
        )}
      </div>
    </div>
  )
}