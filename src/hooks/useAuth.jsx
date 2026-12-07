import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase'

const AuthContext = createContext({ user: null, ready: false })
export const useAuth = () => useContext(AuthContext)

async function ensureUserDoc(user) {
  const ref = doc(db, 'users', user.uid)
  const snap = await getDoc(ref)
  if (snap.exists() && snap.data().createdAt) return
  await setDoc(ref, {
    displayName: user.displayName || user.email?.split('@')[0] || '',
    email: user.email || '',
    createdAt: serverTimestamp(),
    settings: { year: 2027 },
  }, { merge: true })
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, ready: false })
  useEffect(() => onAuthStateChanged(auth, (user) => {
    setState({ user, ready: true })
    if (user) ensureUserDoc(user).catch((e) => console.warn('User doc not saved yet', e))
  }), [])
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}
