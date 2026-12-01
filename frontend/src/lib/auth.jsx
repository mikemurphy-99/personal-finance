import { createContext, useContext, useState, useEffect } from 'react'
import { startRegistration, startAuthentication } from '@simplewebauthn/browser'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [status, setStatus] = useState(null) // { hasPin, hasWebAuthn }
  const [token, setToken] = useState(() => sessionStorage.getItem('auth_token'))
  const [loading, setLoading] = useState(true)

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/auth/status')
      const data = await res.json()
      setStatus(data)
    } catch (e) {
      setStatus({ hasPin: false, hasWebAuthn: false })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchStatus() }, [])

  const setSession = (t) => {
    if (t) sessionStorage.setItem('auth_token', t)
    else sessionStorage.removeItem('auth_token')
    setToken(t)
  }

  const setup = async (pin) => {
    const res = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    setSession(data.token)
    await fetchStatus()
    return data
  }

  const login = async (pin) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    setSession(data.token)
    return data
  }

  const logout = () => setSession(null)

  const registerFaceId = async () => {
    const optRes = await fetch('/api/auth/webauthn/register-options', {
      headers: { Authorization: `Bearer ${token}` },
    })
    const options = await optRes.json()
    if (!optRes.ok) throw new Error(options.error || 'Failed to get options')
    console.log('WebAuthn options:', JSON.stringify(options, null, 2))
    let attResp
    try {
      attResp = await startRegistration(options)
    } catch (e1) {
      try {
        attResp = await startRegistration({ optionsJSON: options })
      } catch (e2) {
        throw new Error(e1.message || e2.message || 'Biometric prompt failed')
      }
    }
    const regRes = await fetch('/api/auth/webauthn/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(attResp),
    })
    const regData = await regRes.json()
    if (!regRes.ok) throw new Error(regData.error)
    await fetchStatus()
  }

  const authenticateFaceId = async () => {
    const optRes = await fetch('/api/auth/webauthn/auth-options')
    const options = await optRes.json()
    if (!optRes.ok) throw new Error(options.error)
    const authResp = await startAuthentication({ optionsJSON: options }).catch(() => startAuthentication(options))
    const authRes = await fetch('/api/auth/webauthn/authenticate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(authResp),
    })
    const data = await authRes.json()
    if (!authRes.ok) throw new Error(data.error)
    setSession(data.token)
    return data
  }

  const removeFaceId = async () => {
    const res = await fetch('/api/auth/webauthn', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to remove')
    await fetchStatus()
  }

  return (
    <AuthContext.Provider value={{
      status, token, loading, setup, login, logout,
      registerFaceId, authenticateFaceId, removeFaceId, refresh: fetchStatus,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
