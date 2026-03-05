import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Zap,
  BrainCircuit,
  Eye,
  EyeOff
} from 'lucide-react'
import { login, register } from './api'

interface AuthProps {
  onLogin: (token: string, email: string, name?: string, isAdminValue?: boolean) => void
}

export default function AuthPage({ onLogin }: AuthProps) {
  const [isReg, setIsReg] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Password strength logic
  const getPasswordStrength = (pass: string) => {
    let score = 0
    if (pass.length > 6) score += 1
    if (/[A-Z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass)) score += 1
    if (/[^A-Za-z0-9]/.test(pass)) score += 1
    return score
  }

  const strength = getPasswordStrength(password)
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['#ff4d4d', '#ffa64d', '#ffff4d', '#4dff4d']

  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail')
    if (rememberedEmail) {
      setEmail(rememberedEmail)
      setRememberMe(true)
    }
  }, [])

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError('')
    setLoading(true)
    try {
      let res
      if (isReg) {
        res = await register(email, password, name)
      } else {
        res = await login(email, password)
      }

      if (!res.token) {
        throw new Error('No token received from server')
      }

      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email)
      } else {
        localStorage.removeItem('rememberedEmail')
      }

      localStorage.setItem('token', res.token)
      if (res.name) localStorage.setItem('userName', res.name)
      if (res.email) localStorage.setItem('userEmail', res.email)

      onLogin(res.token, res.email, res.name, res.isAdmin)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit()
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: '#f8fafc',
      fontFamily: "'Inter', sans-serif"
    }}>
      {/* Left Panel: Brand & Features */}
      <div style={{
        flex: 1,
        background: 'linear-gradient(135deg, #023047 0%, #0d47a1 100%)',
        display: 'none', // Hidden on mobile
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '80px',
        color: 'white',
        position: 'relative',
        overflow: 'hidden'
      }} className="auth-left-panel">
        <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '400px', height: '400px', background: 'rgba(0, 212, 255, 0.1)', borderRadius: '50%', filter: 'blur(80px)' }}></div>
        <div style={{ position: 'absolute', bottom: '-5%', left: '-5%', width: '300px', height: '300px', background: 'rgba(33, 158, 188, 0.15)', borderRadius: '50%', filter: 'blur(60px)' }}></div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div style={{ fontSize: '32px', fontWeight: 900, color: '#00d4ff', marginBottom: '40px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="/logo.png" alt="Logo" style={{ width: '40px', height: '40px', borderRadius: '12px' }} />
            <span>ELEVARE</span>
          </div>
          <h2 style={{ fontSize: '48px', fontWeight: 800, marginBottom: '24px', lineHeight: 1.2 }}>
            Your Intelligent <br /> Learning Workspace
          </h2>
          <p style={{ fontSize: '18px', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '48px', maxWidth: '500px', lineHeight: 1.6 }}>
            Join thousands of learners mastering complex skills through AI-powered personalized roadmaps and interactive micro-lessons.
          </p>

          <div style={{ display: 'grid', gap: '24px' }}>
            {[
              { icon: <BrainCircuit size={24} color="#00d4ff" />, title: "Personalized Paths", desc: "Curriculums that adapt to your pace and goals." },
              { icon: <Zap size={24} color="#00d4ff" />, title: "AI-Powered Content", desc: "Generate high-quality theory and practice instantly." },
              { icon: <CheckCircle2 size={24} color="#00d4ff" />, title: "Verified Mastery", desc: "Track progress and earn certificates of completion." }
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', gap: '16px' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  {f.icon}
                </div>
                <div>
                  <h4 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>{f.title}</h4>
                  <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.5)' }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right Panel: Form */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px'
      }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{ maxWidth: '440px', width: '100%' }}
        >
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#023047', marginBottom: '8px' }}>
              {isReg ? 'Create an account' : 'Welcome back'}
            </h1>
            <p style={{ color: '#718096' }}>
              {isReg ? 'Start your journey with Elevare today.' : 'Please enter your details to sign in.'}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                style={{
                  background: '#fef2f2',
                  color: '#ef4444',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: 500,
                  marginBottom: '24px',
                  border: '1px solid #fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <ShieldCheck size={18} /> {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
            {isReg && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#023047', marginBottom: '8px' }}>Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={isReg}
                    style={{
                      width: '100%',
                      padding: '12px 16px 12px 48px',
                      borderRadius: '12px',
                      border: '2px solid #e2e8f0',
                      fontSize: '15px',
                      outline: 'none',
                      transition: 'all 0.2s ease'
                    }}
                    className="auth-input"
                  />
                </div>
              </div>
            )}

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#023047', marginBottom: '8px' }}>Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '12px 16px 12px 48px',
                    borderRadius: '12px',
                    border: '2px solid #e2e8f0',
                    fontSize: '15px',
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  className="auth-input"
                />
              </div>
            </div>

            <div style={{ marginBottom: isReg ? '12px' : '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={{ fontSize: '14px', fontWeight: 600, color: '#023047' }}>Password</label>
                {!isReg && <a href="#" style={{ fontSize: '13px', color: '#219EBC', fontWeight: 600, textDecoration: 'none' }}>Forgot password?</a>}
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '12px 16px 12px 48px',
                    borderRadius: '12px',
                    border: '2px solid #e2e8f0',
                    fontSize: '15px',
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  className="auth-input"
                />
                <div
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: '#94a3b8' }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </div>
              </div>
            </div>

            {isReg && password.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#718096' }}>Strength: {strengthLabels[strength - 1] || 'Too short'}</span>
                </div>
                <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden', display: 'flex', gap: '4px' }}>
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        background: i < strength ? strengthColors[strength - 1] : 'transparent',
                        borderRadius: '3px',
                        transition: 'all 0.3s ease'
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <label htmlFor="remember" style={{ fontSize: '14px', color: '#64748b', cursor: 'pointer' }}>Remember me</label>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '12px',
                background: loading ? '#cbd5e0' : '#023047',
                color: 'white',
                fontSize: '16px',
                fontWeight: 700,
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {loading ? 'Processing...' : (isReg ? 'Create Account' : 'Sign In')}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '32px', color: '#64748b', fontSize: '15px' }}>
            {isReg ? 'Already have an account?' : 'Don\'t have an account?'} {' '}
            <button
              onClick={() => {
                setIsReg(!isReg)
                setError('')
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#219EBC',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
                fontSize: '15px'
              }}
            >
              {isReg ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </motion.div>
      </div>

      <style>{`
        @media (min-width: 1024px) {
          .auth-left-panel {
            display: flex !important;
          }
        }
        .auth-input:focus {
          border-color: #219EBC !important;
          box-shadow: 0 0 0 4px rgba(33, 158, 188, 0.1) !important;
        }
      `}</style>
    </div>
  )
}
