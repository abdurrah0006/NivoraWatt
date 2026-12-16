const TOKEN_KEY = 'nivorawatt.sessionToken';
const LEGACY_TOKEN_KEYS = ['nivorawatt.adminToken', 'nevora-watt.adminToken', 'campuswatt.adminToken'];
let memoryToken;

// Storage
export function readToken() {
  if (memoryToken !== undefined) return memoryToken;
  try {
    const storage = window.sessionStorage;
    return storage.getItem(TOKEN_KEY) ?? LEGACY_TOKEN_KEYS.map((key) => storage.getItem(key)).find(Boolean) ?? '';
  } catch {
    return '';
  }
}

export function saveToken(token) {
  memoryToken = token;
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
    LEGACY_TOKEN_KEYS.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    return;
  }
}

export function clearToken() {
  memoryToken = '';
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
    LEGACY_TOKEN_KEYS.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    return;
  }
}

// Expiry
export function readTokenExpiryMs(token) {
  try {
    const payloadPart = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(window.atob(payloadPart));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}
