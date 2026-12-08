export function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`traveldesk:${key}`)) ?? fallback; }
  catch { return fallback; }
}
export function save(key, value) {
  try { localStorage.setItem(`traveldesk:${key}`, JSON.stringify(value)); return true; }
  catch { return false; }
}
export function id() { return crypto.randomUUID(); }
export function money(value) { return new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'}).format(value); }
