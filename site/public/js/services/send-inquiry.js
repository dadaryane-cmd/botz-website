import { sendFormspark } from './formspark.js'
import { isHubspotSetUp, sendToHubspot } from './hubspot.js'

/**
 * Deliver an inquiry email through Formspark (site.formsparkFormId). Throws when it was not
 * accepted; the forms then offer the visitor email and WhatsApp instead.
 *
 * When HubSpot is set up, the inquiry is also added there as a contact (the CRM), at the same
 * time. The email stays the record that counts: HubSpot failing is logged, never shown to the
 * visitor and never stops the email.
 */
export async function sendInquiry(site, email) {
  if (!site.formsparkFormId) throw new Error('No delivery service is set up')
  const crmCopy = isHubspotSetUp(site) ? copyToCrm(site, email) : null
  await sendFormspark(site.formsparkFormId, email)
  await crmCopy
}

async function copyToCrm(site, email) {
  try {
    await sendToHubspot(site, email)
  } catch (error) {
    console.warn('Inquiry not added to HubSpot:', error.message)
  }
}
