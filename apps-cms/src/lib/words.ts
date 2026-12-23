/** Checks and messages that the forms in the browser and the server share. */
export const EMAIL_MESSAGE = 'Use a full email address, for example name@example.com'
export const LINK_MESSAGE = 'Paste the whole link, starting with https://'
export const validEmail = (value: unknown) =>
  typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
export const isWebLink = (value: unknown) => {
  try {
    return new URL(String(value)).protocol === 'https:'
  } catch {
    return false
  }
}
