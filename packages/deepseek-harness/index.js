/**
 * deepseek-harness-arabic-rtl — host half (Node). Nothing runs on the host: the fix lives
 * in the web client half (lib/client.js). This row only makes the package a
 * Loader entry so the client module system loads its `./client` export.
 */
export const name = 'deepseek-harness-arabic-rtl'
export function apply() {}
