const STORAGE_KEY = 'inventoryApp.bulletinBoardLastSeenAt'

// Per-browser, not synced — same as editorName (state/editor.ts). The
// notification count is just "what's new since I last opened this tab on
// this device," not a cross-device read receipt.
export function getBulletinBoardLastSeenAt(): number {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? Number(stored) || 0 : 0
  } catch {
    return 0
  }
}

export function markBulletinBoardSeenNow(): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()))
  } catch {
    // ignore write failures (e.g. storage disabled)
  }
}
