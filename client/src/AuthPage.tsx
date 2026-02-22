import React, { useState } from 'react'
import { login, register } from './api'

interface AuthProps {
  onLogin: (token: string) => void
}

export default function AuthPage({ onLogin }: AuthProps) {
  const [isReg, setIsReg] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      let res
      if (isReg) {
        res = await register(email, password, name)
      } else {
        res = await login(email, password)
      }
      localStorage.setItem('token', res.token)
      onLogin(res.token)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '50px auto', padding: 20, border: '1px solid #ccc' }}>
      <h2>{isReg ? 'Register' : 'Login'}</h2>
      {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}
      <div style={{ marginBottom: 12 }}>
        <label>Email: </label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
      </div>
      {isReg && (
        <div style={{ marginBottom: 12 }}>
          <label>Name: </label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      )}
      <div style={{ marginBottom: 12 }}>
        <label>Password: </label>
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" />
      </div>
      <button onClick={handleSubmit} disabled={loading}>
        {loading ? 'Loading...' : isReg ? 'Register' : 'Login'}
      </button>
      <p>
        {isReg ? 'Already have account? ' : 'New user? '}
        <a onClick={() => setIsReg(!isReg)} style={{ cursor: 'pointer', color: 'blue' }}>
          {isReg ? 'Login' : 'Register'}
        </a>
      </p>
    </div>
  )
}
