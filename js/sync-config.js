// Life RPG sync endpoint.
// Paste the deployed Apps Script web app URL here after the one-time setup
// in apps-script/SETUP.md. The URL is not known yet, so this stays empty.
// Example shape only: https://script.google.com/macros/s/DEPLOYMENT_ID/exec
export const SYNC_WEBAPP_URL = '';

export function configuredSyncUrl(url = SYNC_WEBAPP_URL) {
  const value = String(url || '').trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(value) ? value : '';
}
