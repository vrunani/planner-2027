/** Turns Firebase errors into plain English. Raw error text is never shown. */
export class UserError extends Error {}

const MESSAGES = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/invalid-email': 'This email is not valid. Example: name@gmail.com',
  'auth/missing-email': 'Please enter your email.',
  'auth/missing-password': 'Please enter your password.',
  'auth/email-already-in-use': 'This email already has an account. Please log in.',
  'auth/weak-password': 'Your password needs at least 6 characters.',
  'auth/password-does-not-meet-requirements': 'This password is too weak. Try a longer one.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes.',
  'auth/network-request-failed': 'No internet. Please check your connection.',
  'auth/user-disabled': 'This account has been turned off.',
  'auth/popup-closed-by-user': 'The Google window was closed. Please try again.',
  'auth/cancelled-popup-request': 'The Google window was closed. Please try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/account-exists-with-different-credential': 'This email uses another sign-in method. Try that one.',
  'auth/operation-not-allowed': 'This sign-in method is not turned on yet.',
  'auth/unauthorized-domain': 'Google sign-in is not allowed on this website yet.',
  'storage/unauthorized': 'You do not have permission to upload this photo.',
  'storage/unauthenticated': 'Please log in again.',
  'storage/retry-limit-exceeded': 'The upload took too long. Check your internet and try again.',
  'storage/quota-exceeded': 'Photo storage is not available right now.',
  'storage/bucket-not-found': 'Photo storage is not set up yet.',
  'storage/unknown': 'Photo upload failed. Photo storage may not be set up yet.',
  'permission-denied': 'You do not have permission to do this. Please log in again.',
  unavailable: 'No internet. Please check your connection.',
  'resource-exhausted': 'The daily limit is reached. Please try again tomorrow.',
}

export function friendly(error, fallback = 'Something went wrong. Please try again.') {
  if (error instanceof UserError) return error.message
  return MESSAGES[error?.code] || fallback
}
