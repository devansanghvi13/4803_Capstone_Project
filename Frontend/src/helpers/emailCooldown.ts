const cooldowns = new Map<string, number>();

export function startEmailCooldown(email: string) {
  const key = 'stocksavvy:resend:' + email.toLowerCase();
  const until = Date.now() + 60_000;
  cooldowns.set(key, until);
  try { sessionStorage.setItem(key, String(until)); } catch { /* In-memory fallback. */ }
  return until;
}

export function getEmailCooldown(email: string) {
  const key = 'stocksavvy:resend:' + email.toLowerCase();
  try { return Number(sessionStorage.getItem(key)) || cooldowns.get(key) || 0; }
  catch { return cooldowns.get(key) || 0; }
}
