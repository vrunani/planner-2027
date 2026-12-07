import { getStorageLazy } from '../firebase'

/** Firebase Storage is loaded only when a photo is uploaded or removed. */
export async function putImage(path, blob) {
  const [{ ref, uploadBytes, getDownloadURL }, storage] = await Promise.all([import('firebase/storage'), getStorageLazy()])
  const target = ref(storage, path)
  await uploadBytes(target, blob, { contentType: 'image/jpeg' })
  return getDownloadURL(target)
}

export async function removeFile(path) {
  const [{ ref, deleteObject }, storage] = await Promise.all([import('firebase/storage'), getStorageLazy()])
  await deleteObject(ref(storage, path))
}

/** Adds a version to the photo URL so a replaced photo is never shown from an old cache. */
export const bust = (m) => {
  if (!m?.photoUrl) return ''
  const v = m.uploadedAt?.toMillis ? m.uploadedAt.toMillis() : 0
  if (!v) return m.photoUrl
  return `${m.photoUrl}${m.photoUrl.includes('?') ? '&' : '?'}v=${v}`
}
