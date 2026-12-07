export const getAuth = () => ({})
export const onAuthStateChanged = (_a, cb) => { setTimeout(() => cb({ uid: 'u1', displayName: 'Vrunani', email: 'v@example.com' }), 0); return () => {} }
export const signOut = async () => {}
export class GoogleAuthProvider {}
export const signInWithPopup = async () => {}
export const signInWithEmailAndPassword = async () => {}
export const createUserWithEmailAndPassword = async () => {}
export const sendPasswordResetEmail = async () => {}
