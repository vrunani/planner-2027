import { useState } from 'react'
import { GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase'
import { friendly } from '../lib/errors'

export default function Login() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [note, setNote] = useState('')
  const [wait, setWait] = useState(false)

  const run = async (fn, ok = '') => {
    setNote(''); setWait(true)
    try { await fn(); setNote(ok) } catch (e) { setNote(friendly(e)) }
    setWait(false)
  }
  const submit = (e) => {
    e.preventDefault()
    if (!email.trim() && !password) return setNote('Please enter your email and password.')
    if (!email.trim()) return setNote('Please enter your email.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setNote(friendly({ code: 'auth/invalid-email' }))
    if (!password) return setNote('Please enter your password.')
    if (mode === 'signup' && password.length < 6) return setNote(friendly({ code: 'auth/weak-password' }))
    run(() => (mode === 'login' ? signInWithEmailAndPassword : createUserWithEmailAndPassword)(auth, email.trim(), password))
  }
  return (
    <div className="center">
      <form className="login" onSubmit={submit} noValidate>
        <h1>2027 planner</h1>
        <button type="button" className="big" disabled={wait} onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))}>Continue with Google</button>
        <p className="or">or use email</p>
        <label>Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password"  autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="big pinkbtn" disabled={wait}>{mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setNote('') }}>
          {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
        </button>
        {mode === 'login' && (
          <button type="button" className="link" onClick={() => (email.trim()
            ? run(() => sendPasswordResetEmail(auth, email.trim()), 'If this email has an account, a reset link is on its way.')
            : setNote('Enter your email first.'))}>Forgot password</button>
        )}
        {note && <p role="alert" className="note">{note}</p>}
      </form>
    </div>
  )
}
