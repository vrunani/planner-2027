export const getStorage = () => ({})
export const ref = (_s, p) => ({ p })
export const uploadBytes = async () => {}
export const getDownloadURL = async (r) => `/vision-board.jpg?alt=media&t=${encodeURIComponent(r.p)}`
export const deleteObject = async () => {}
