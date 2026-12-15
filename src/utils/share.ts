export type ShareResult = 'shared' | 'copied' | 'cancelled'

/**
 * Shares a link with the Web Share API when the device has one, otherwise copies it to the clipboard.
 * Throws if neither works. Resolves to 'cancelled' when the person closes the share sheet.
 */
export async function shareLink(data: { title: string; text?: string; url?: string }): Promise<ShareResult> {
  const url = data.url ?? window.location.href
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: data.title, text: data.text, url })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      // any other failure: fall through to the clipboard
    }
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}
