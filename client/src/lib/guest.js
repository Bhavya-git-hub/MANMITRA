const KEY = 'mm_guest_key';

/**
 * Stable anonymous identity for guest chat.
 *
 * The backend's guest mode keys anonymous conversations by an opaque `guestKey`
 * (min 6 chars) instead of an account, so a student can talk to Mitra without
 * ever signing up. We persist one random key in localStorage so their history
 * survives a reload. It is deliberately NOT a secret and carries no identity —
 * it only scopes "which anonymous conversations are mine" on this device.
 */
export function getGuestKey() {
  let key = localStorage.getItem(KEY);
  if (!key) {
    key = `g_${crypto.randomUUID().replace(/-/g, '')}`;
    localStorage.setItem(KEY, key);
  }
  return key;
}

/** Drop the guest identity (e.g. after signing up, or "forget my history"). */
export function clearGuestKey() {
  localStorage.removeItem(KEY);
}
