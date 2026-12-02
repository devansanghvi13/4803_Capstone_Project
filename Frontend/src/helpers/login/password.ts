export const minPasswordLength = 6;

export function passwordLengthError(password: string) {
  return Array.from(password).length < minPasswordLength
    ? `Use at least ${minPasswordLength} characters for your password.`
    : undefined;
}
