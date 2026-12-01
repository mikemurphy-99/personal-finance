import { useState } from 'react'
import { useAuth } from '../lib/auth'

export default function LockScreen() {
  const { status, setup, login, authenticateFaceId } = useAuth()
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSetup = status && !status.hasPin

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
      setError(err.message || 'Face ID failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-950 px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4">
            $
          </div>
          <h1 className="text-2xl font-semibold">{isSetup ? 'Set a PIN' : 'Unlock Finance'}</h1>
          <p className="text-surface-400 text-sm mt-1">
            {isSetup ? 'Create a PIN to secure the app' : 'Enter your PIN'}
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
            autoFocus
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
              required
            />
          )}
          {error && <div className="text-red-400 text-sm text-center">{error}</div>}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {isSetup ? 'Set PIN' : 'Unlock'}
          </button>
        </form>

        {!isSetup && status?.hasWebAuthn && (
          <button onClick={handleFaceId} className="btn-secondary w-full" disabled={busy}>
            Unlock with Face ID
          </button>
        )}
      </div>
    </div>
  )
}
