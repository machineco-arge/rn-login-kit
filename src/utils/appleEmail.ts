// Hermes provides it; React Native's types do not declare it.
declare const atob: (data: string) => string;

/**
 * Stands in for the email only when neither Apple nor the host knows it.
 * Not a real address: never show it or treat it as one account's identity.
 */
export const NO_EMAIL_PROVIDED = 'No Email Provided';

/**
 * Apple returns `email` only on the first authorization, but the identity token
 * also carries it on later sign-ins. The token comes straight from Apple's SDK
 * and the backend verifies it, so it is only read here.
 */
export const getEmailFromIdentityToken = (
  identityToken: string,
): string | null => {
  try {
    const payload = identityToken
      .split('.')[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const {email} = JSON.parse(atob(padded));
    return typeof email === 'string' && email ? email : null;
  } catch {
    return null;
  }
};
