// Life RPG sync endpoint.
// Deployed Apps Script web app URL. Devices read this from the app config.
export const SYNC_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycby6BaQ-7Q8ywgMQpqHsT_j5HjpJjDLeP7UUWaGfEMQHQx2k6i2p-VVxG5zHa1EzpzY/exec';

export function configuredSyncUrl(url = SYNC_WEBAPP_URL) {
  const value = String(url || '').trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(value) ? value : '';
}
