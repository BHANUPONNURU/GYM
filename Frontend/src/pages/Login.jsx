import { useState } from 'react'
import { BarChart3, Dumbbell, Eye, EyeOff, LockKeyhole, LogIn, Mail, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authApi } from '../services/api'
import './Login.css'

export default function Login() {
  const { login, loading: authLoading, error: authError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isRegister = location.pathname === '/register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)
  const [localError, setLocalError] = useState(null)
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem('pulsefit_remember') !== 'false')

  function switchMode(register) {
    setLocalError(null)
    setMessage(null)
    navigate(register ? '/register' : '/login')
    localStorage.setItem('pulsefit_remember', String(rememberMe))
  }

  async function handleAuth(event) {
    event.preventDefault()
    setLocalError(null)
    setMessage(null)
    if (isRegister && password.length < 8) {
      setLocalError('Use at least 8 characters for your password.')
      return
    }
    setLoading(true)
    try {
      if (isRegister) {
        await authApi.register({ username: username.trim() || email.trim(), email: email.trim(), password })
        setMessage('Account created successfully. Signing you in…')
      }
      const ok = await login(isRegister ? (username.trim() || email.trim()) : email.trim(), password)
      if (ok) {
        if (!rememberMe) {
          sessionStorage.setItem('pulsefit_token', localStorage.getItem('pulsefit_token') || '')
          sessionStorage.setItem('pulsefit_user', localStorage.getItem('pulsefit_user') || '')
          localStorage.removeItem('pulsefit_token')
          localStorage.removeItem('pulsefit_user')
        }
        const role = String(ok.role || '').replace(/^ROLE_/, '').toUpperCase()
        const roleHome = { ADMIN: '/admin/dashboard', MANAGER: '/manager/dashboard', USER: '/user/dashboard' }[role] || '/dashboard'
        navigate(location.state?.from?.pathname || roleHome, { replace: true })
      }
    } catch (error) {
      setLocalError(error.response?.data?.message || error.message || 'Authentication failed. Please verify your details.')
    } finally {
      setLoading(false)
    }
  }

  const displayError = localError || authError
  const busy = loading || authLoading

  return (
    <main className="auth-page" id="home">
      <nav className="auth-navbar" aria-label="Primary navigation">
        <a className="auth-nav-logo" href="/"><span className="auth-brand-mark"><Dumbbell size={19} /></span><strong>PULSE<span>FIT</span></strong></a>
        <div className="auth-nav-links"><a href="/#home">Home</a><a href="/#about">About</a><a href="/#contact">Contact</a></div>
        <div className="auth-nav-actions"><button type="button" className={!isRegister ? 'selected' : ''} onClick={() => switchMode(false)}>Sign in</button><button type="button" className={isRegister ? 'selected' : ''} onClick={() => switchMode(true)}>Register</button></div>
      </nav>
      <section className="auth-brand-panel" aria-label="PulseFit overview">
        <div className="auth-brand"><span className="auth-brand-mark"><Dumbbell size={22} /></span><span>PULSE<span>FIT</span></span></div>
        <div className="auth-brand-copy" id="about"><span className="auth-eyebrow">HEALTH CLUB OPERATIONS</span><h1>Transform Your Gym Management.</h1><p>Manage members, trainers, memberships, payments, and fitness operations in one powerful platform.</p></div>
        <div className="auth-feature-list">
          <div><span className="auth-feature-icon"><Users size={17} /></span><p><strong>Smart Member Management</strong><small>Keep every member profile organized.</small></p></div>
          <div><span className="auth-feature-icon"><ShieldCheck size={17} /></span><p><strong>Easy Membership Tracking</strong><small>Stay ahead of renewals and expiry.</small></p></div>
          <div><span className="auth-feature-icon"><BarChart3 size={17} /></span><p><strong>Powerful Analytics Dashboard</strong><small>Make confident, data-led decisions.</small></p></div>
        </div>
        <div className="auth-panel-orb auth-panel-orb-one" /><div className="auth-panel-orb auth-panel-orb-two" />
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="auth-brand-mark"><Dumbbell size={20} /></span><strong>PULSE<span>FIT</span></strong></div>
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode"><button type="button" role="tab" aria-selected={!isRegister} className={!isRegister ? 'active' : ''} onClick={() => switchMode(false)}><LogIn size={15} /> Sign in</button><button type="button" role="tab" aria-selected={isRegister} className={isRegister ? 'active' : ''} onClick={() => switchMode(true)}><UserPlus size={15} /> Register</button></div>
          <div className="auth-heading"><span className="auth-kicker">WELCOME TO PULSEFIT</span><h2>{isRegister ? 'Create your operator account' : 'Welcome Back!'}</h2><p>{isRegister ? 'Get your club operations moving in minutes.' : 'Sign in to access your gym operations dashboard.'}</p></div>
          {displayError && <div className="auth-alert auth-alert-error" role="alert">{displayError}</div>}
          {message && <div className="auth-alert auth-alert-success" role="status">{message}</div>}
          <form onSubmit={handleAuth} noValidate>
            {isRegister && <label className="auth-field"><span>Operator name</span><div className="auth-input"><Users size={17} /><input autoComplete="name" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Your name" required /></div></label>}
            <label className="auth-field"><span>Email address</span><div className="auth-input"><Mail size={17} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@pulsefit.com" required /></div></label>
            <label className="auth-field"><span>Password</span><div className="auth-input"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{isRegister && <small>Use at least 8 characters.</small>}</label>
            {!isRegister && <div className="auth-form-options"><label><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /> <span>Remember me</span></label><button type="button" onClick={() => setMessage('Please contact your gym administrator to reset your password.')}>Forgot password?</button></div>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? <><span className="auth-spinner" />Signing in…</> : isRegister ? 'Create account' : 'Sign in'}<span>↗</span></button>
          </form>
          <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to PulseFit?'} <button type="button" onClick={() => switchMode(!isRegister)}>{isRegister ? 'Sign in' : 'Create an account'}</button></p>
          <p className="auth-legal">By continuing, you agree to PulseFit’s secure operations policy.</p>
        </div>
      </section>
    </main>
  )
}
