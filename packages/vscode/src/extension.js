// Arabic RTL for AI Chat — VS Code-family extension entry.
'use strict'
const vscode = require('vscode')
const path = require('path')
const fs = require('fs')
const os = require('os')

const STATE_DIR = path.join(os.homedir(), '.arabic-rtl-fix')
const STATE_FILE = path.join(STATE_DIR, 'state.json')

let patcher
async function lib() {
  if (!patcher) patcher = await import(require('url').pathToFileURL(path.join(__dirname, 'patcher.mjs')).href)
  return patcher
}

function saveState(state) {
  try { fs.mkdirSync(STATE_DIR, { recursive: true }); fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2)) } catch {}
}

function summarize(extResults, wbResults) {
  const exts = extResults.filter(r => r.files.length).map(r => r.id)
  const errors = [...extResults.flatMap(r => r.files), ...wbResults].filter(f => f.result === 'error')
  return { exts, errors, changed: [...extResults.flatMap(r => r.files), ...wbResults].some(f => f.result === 'patched' || f.result === 'removed') }
}

async function run(context, { remove = false, quiet = false } = {}) {
  const p = await lib()
  const cfg = vscode.workspace.getConfiguration('arabicRtl')
  const extResults = p.patchExtensions({ remove, css: p.loadCss(__dirname) })
  const wbResults = (cfg.get('patchWorkbench') || remove) ? p.patchWorkbench(vscode.env.appRoot, { remove, css: p.loadCss(__dirname) }) : []
  const s = summarize(extResults, wbResults)
  await context.globalState.update('arabicRtl.applied', !remove)
  await context.globalState.update('arabicRtl.fingerprint', remove ? undefined : fingerprint(extResults))
  saveState({ applied: !remove, appRoot: vscode.env.appRoot, version: p.VERSION })
  if (s.errors.length) {
    vscode.window.showWarningMessage(`Arabic RTL Fix: ${s.errors.length} file(s) could not be changed. ${s.errors[0].error}`)
  }
  if (s.changed || !quiet) {
    const what = remove ? 'removed' : `applied to ${s.exts.length ? s.exts.join(', ') : 'no AI extension found yet'}${wbResults.length ? ' and the editor chat panel' : ''}`
    const pick = await vscode.window.showInformationMessage(`Arabic RTL Fix ${what}. Reload the window to see it.`, 'Reload Window')
    if (pick === 'Reload Window') vscode.commands.executeCommand('workbench.action.reloadWindow')
  }
}

function fingerprint(extResults) {
  return JSON.stringify([vscode.version, vscode.env.appRoot, ...extResults.map(r => r.dir).sort()])
}

async function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('arabicRtl.apply', () => run(context)),
    vscode.commands.registerCommand('arabicRtl.remove', () => run(context, { remove: true })),
    vscode.commands.registerCommand('arabicRtl.status', async () => {
      const p = await lib()
      const lines = p.findAiExtensions().map(e => `${e.id}`)
      const wb = path.join(vscode.env.appRoot, 'out', 'vs', 'workbench', 'workbench.desktop.main.css')
      vscode.window.showInformationMessage(`Arabic RTL Fix — AI extensions found: ${lines.join(', ') || 'none'}. Editor chat panel: ${p.isPatched(wb) ? 'fixed' : 'not fixed'}.`)
    }),
  )

  const applied = context.globalState.get('arabicRtl.applied')
  if (applied === undefined) {
    const pick = await vscode.window.showInformationMessage(
      'Arabic RTL Fix: fix Arabic text direction in your AI chat panels now? (You can remove it any time with "Arabic RTL Fix: Remove".)',
      'Apply', 'Not now')
    if (pick === 'Apply') await run(context)
    else await context.globalState.update('arabicRtl.applied', false)
    return
  }
  if (applied && vscode.workspace.getConfiguration('arabicRtl').get('reapplyAfterUpdates')) {
    // Updates of the editor or of an AI extension replace the patched files.
    const p = await lib()
    const now = fingerprint(p.findAiExtensions().map(e => ({ dir: e.dir })))
    if (now !== context.globalState.get('arabicRtl.fingerprint')) await run(context, { quiet: true })
  }
}

function deactivate() {}
module.exports = { activate, deactivate }
