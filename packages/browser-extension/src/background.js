// Arabic RTL for AI Chat — background: "Fix this site" for self-hosted chats
// (Open WebUI, LibreChat, LobeChat...) via the toolbar button.
const api = globalThis.browser ?? globalThis.chrome

async function scriptIdFor(origin) { return 'site-' + origin.replace(/[^a-z0-9]/gi, '_') }

api.action.onClicked.addListener(async (tab) => {
  if (!tab.url || !/^https?:/.test(tab.url)) return
  const origin = new URL(tab.url).origin + '/*'
  const granted = await api.permissions.request({ origins: [origin] })
  if (!granted) return
  const id = await scriptIdFor(origin)
  const existing = await api.scripting.getRegisteredContentScripts({ ids: [id] })
  if (existing.length) {
    await api.scripting.unregisterContentScripts({ ids: [id] })
    await api.permissions.remove({ origins: [origin] })
    api.tabs.reload(tab.id)
    return
  }
  await api.scripting.registerContentScripts([{ id, matches: [origin], css: ['arabic-rtl.css'], runAt: 'document_start', persistAcrossSessions: true }])
  await api.scripting.insertCSS({ target: { tabId: tab.id, allFrames: true }, files: ['arabic-rtl.css'] })
})
