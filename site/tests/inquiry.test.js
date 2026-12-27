import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  initialService,
  inquiryEmail,
  serviceFromSearch,
  splitContact,
  suggestedContact,
  validateInquiry,
} from '../public/js/forms/inquiry.js'
import { formsparkBody } from '../public/js/services/formspark.js'
import { sendInquiry } from '../public/js/services/send-inquiry.js'

const valid = {
  name: 'Ani',
  contact: 'ani@example.com',
  service: 'seo',
  message: 'Hello there',
}

describe('splitContact', () => {
  it('reads an address with "@" as an email, anything else as a phone number', () => {
    assert.deepEqual(splitContact('ani@example.com'), { email: 'ani@example.com', phone: '' })
    assert.deepEqual(splitContact('+374 91 003099'), { email: '', phone: '+374 91 003099' })
  })
})

describe('validateInquiry', () => {
  it('needs only a name and a phone number or an email', () => {
    assert.deepEqual(validateInquiry(valid), {})
    assert.deepEqual(validateInquiry({ name: 'Ani', contact: '+374 91 003099' }), {})
    assert.deepEqual(validateInquiry({ ...valid, service: '', message: '' }), {})
  })

  it('asks for a way to reach the visitor', () => {
    assert.deepEqual(validateInquiry({ name: 'A', contact: '' }), {
      name: 'required',
      contact: 'needEmailOrPhone',
    })
  })

  it('rejects a malformed email or phone number', () => {
    assert.equal(validateInquiry({ ...valid, contact: 'ani@' }).contact, 'invalidEmail')
    assert.equal(validateInquiry({ ...valid, contact: 'abc' }).contact, 'invalidPhone')
  })
})

describe('initialService', () => {
  it('prefers the chosen package, then add-ons, then the page', () => {
    const base = { packageCategory: null, hasAddons: false, pageService: 'seo' }
    assert.equal(initialService({ ...base, packageCategory: 'smm', hasAddons: true }), 'smm')
    assert.equal(initialService({ ...base, hasAddons: true }), 'addon')
    assert.equal(initialService(base), 'seo')
    assert.equal(initialService({ ...base, pageService: undefined }), '')
  })

  it('puts the service a link asked for first', () => {
    const base = { packageCategory: 'seo', hasAddons: true, pageService: 'seo' }
    assert.equal(initialService({ ...base, requested: 'smm' }), 'smm')
  })
})

describe('serviceFromSearch', () => {
  it('reads a known service from ?service=', () => {
    assert.equal(serviceFromSearch('?service=smm'), 'smm')
    assert.equal(serviceFromSearch('?lang=hy&service=website'), 'website')
  })

  it('ignores missing or unknown services', () => {
    assert.equal(serviceFromSearch(''), null)
    assert.equal(serviceFromSearch('?service=coffee'), null)
  })
})

describe('suggestedContact', () => {
  const people = [
    { key: 'mariam', services: ['smm', 'bundle'] },
    { key: 'edgar', services: ['seo', 'website', 'bundle'] },
  ]

  it('suggests the one founder who handles the service', () => {
    assert.equal(suggestedContact(people, 'smm'), 'mariam')
    assert.equal(suggestedContact(people, 'website'), 'edgar')
  })

  it('suggests either founder when both or nobody handle it', () => {
    assert.equal(suggestedContact(people, 'bundle'), 'either')
    assert.equal(suggestedContact(people, 'other'), 'either')
  })
})

describe('inquiryEmail', () => {
  const context = {
    serviceLabel: 'SEO',
    contactName: 'Edgar',
    estimate: '',
    page: 'seo.html',
    language: 'hy',
  }

  it('names the visitor and service in the subject; replies go to the visitor, if they gave an email', () => {
    const email = inquiryEmail(valid, context)
    assert.equal(email.subject, 'New inquiry: Ani · SEO')
    assert.equal(email.replyTo, 'ani@example.com')
    assert.equal(inquiryEmail({ ...valid, contact: '+374 91 003099' }, context).replyTo, null)
  })

  it('puts the contact in the email or phone row, and fills empty values with a dash', () => {
    const { fields } = inquiryEmail({ ...valid, contact: '+374 91 003099', message: '' }, context)
    assert.equal(fields.Phone, '+374 91 003099')
    assert.equal(fields.Email, '—')
    assert.equal(fields.Message, '—')
    assert.equal(fields.Estimate, '—')
    assert.equal(fields.Language, 'HY')
  })
})

describe('formsparkBody', () => {
  const email = { subject: 'New inquiry', replyTo: 'ani@example.com', fields: { Name: 'Ani' } }

  it('sets up the email (subject, sender name, reply-to), then the rows', () => {
    assert.deepEqual(formsparkBody(email), {
      _email: { subject: 'New inquiry', from: 'BOTZ website', replyto: 'ani@example.com' },
      Name: 'Ani',
    })
  })

  it('leaves out reply-to and empty rows, so a dash is never taken as an email address', () => {
    const fields = { Name: 'Ani', Email: '—', Phone: '091 123456', Message: '—' }
    assert.deepEqual(formsparkBody({ ...email, replyTo: null, fields }), {
      _email: { subject: 'New inquiry', from: 'BOTZ website' },
      Name: 'Ani',
      Phone: '091 123456',
    })
  })
})

describe('sendInquiry', () => {
  it('fails when no form is set up, so the visitor is offered email and WhatsApp', async () => {
    await assert.rejects(sendInquiry({}, {}), /No delivery service/)
  })
})
