import { FORMSPARK_ENDPOINT } from '../config.js'
import { postJson } from './post-json.js'

/** What the email rows (js/forms/*.js) hold when the visitor left a field empty. */
const EMPTY = '—'

/**
 * Formspark's format (https://documentation.formspark.io): `_email` sets up the notification
 * email, every other key is a row of it. Empty rows are left out: Formspark takes a row named
 * "Email" as the address to reply to, so it must hold an address or not be there.
 */
export const formsparkBody = ({ subject, replyTo, fields }) => ({
  _email: { subject, from: 'BOTZ website', ...(replyTo && { replyto: replyTo }) },
  ...Object.fromEntries(Object.entries(fields).filter(([, value]) => value && value !== EMPTY)),
})

/** Email `email` (js/forms/inquiry.js inquiryEmail) to the inbox set in the Formspark form. */
export async function sendFormspark(formId, email) {
  const { ok, status } = await postJson(FORMSPARK_ENDPOINT + formId, formsparkBody(email))
  if (!ok) throw new Error(`Formspark responded ${status}`)
}
