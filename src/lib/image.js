import { UserError } from './errors'

/** Resize to max 1000 px on the long side and save as JPEG. */
export async function compressImage(file, max = 1000, quality = 0.82) {
  if (!file.type.startsWith('image/')) throw new UserError('Please choose an image file.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => { throw new UserError('This image format cannot be read. Try a JPG or PNG.') })
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality))
    if (!blob) throw new UserError('Could not compress the image.')
    return blob
  } finally {
    URL.revokeObjectURL(url)
  }
}
