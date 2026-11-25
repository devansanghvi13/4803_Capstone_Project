export function normalizePhone(value: string): string {
  const number = value.replace(/[\s().-]/g, '');
  if (/^\d{10}$/.test(number)) return '+1' + number;
  if (/^1\d{10}$/.test(number)) return '+' + number;
  if (/^\+[1-9]\d{6,14}$/.test(number)) return number;
  throw new Error('Enter a full phone number, like (404) 555-0100.');
}
