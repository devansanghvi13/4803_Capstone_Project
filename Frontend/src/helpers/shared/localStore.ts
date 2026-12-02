// Store details and calendar days are kept in this browser until the backend has somewhere
// to save them. Storage can be blocked or cleared, so every read falls back and every write
// reports whether it worked.
export function readLocal<T>(key: string, normalize: (value: unknown) => T): T {
  let value: unknown = null;
  try {
    const raw = localStorage.getItem(key);
    if (raw) value = JSON.parse(raw);
  } catch {
    // Blocked storage or malformed JSON both fall back to the defaults.
  }
  return normalize(value);
}

export function writeLocal(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
