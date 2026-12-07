/** Remembers when anything was last saved, so the search index knows when its copy is out of date. */
let dirtyAt = 0
export const markDirty = () => { dirtyAt = Date.now() }
export const lastDirty = () => dirtyAt
