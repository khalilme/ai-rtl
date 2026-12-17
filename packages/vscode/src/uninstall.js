// Runs when the extension is uninstalled: take every patch back out.
'use strict'
const path = require('path')
const fs = require('fs')
const os = require('os')
;(async () => {
  const p = await import(require('url').pathToFileURL(path.join(__dirname, 'patcher.mjs')).href)
  p.patchExtensions({ remove: true })
  try {
    const state = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.arabic-rtl-fix', 'state.json'), 'utf8'))
    if (state.appRoot) p.patchWorkbench(state.appRoot, { remove: true })
  } catch {}
})()
