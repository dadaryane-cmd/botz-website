/**
 * Pages CMS configuration (https://pagescms.org): which content files can be edited and with
 * which form fields. `npm run cms` writes it to /.pages.yml at the repository root, where
 * Pages CMS reads it.
 *
 * Pages CMS saves only the fields declared here, so every key in the content JSON must be
 * declared (tests/cms.test.js checks this). Layout keys editors should not change are `hidden`.
 */
import { readFileSync } from 'node:fs'
import {
  CONTRACT_LENGTHS,
  INQUIRY_SERVICES,
  LANGUAGE_NAMES,
  LANGUAGES,
  PACKAGE_CATEGORIES,
  PAGES,
  SOCIAL_NETWORKS,
} from '../public/js/config.js'

const CONTENT = 'site/public/content'
const readContent = (file) =>
  JSON.parse(readFileSync(new URL(`../public/content/${file}`, import.meta.url)))

/* ---------- field helpers ---------- */

/** Text in all three languages: one line, or a paragraph with `long`. */
const text = (name, label, { long = false, description } = {}) => ({
  name,
  label,
  component: long ? 'paragraph' : 'line',
  ...(description && { description }),
})
const string = (name, label, extra = {}) => ({ name, label, type: 'string', ...extra })
const number = (name, label, extra = {}) => ({ name, label, type: 'number', ...extra })
const contractLength = (name, label) =>
  number(name, label, { description: `One of ${CONTRACT_LENGTHS.join(', ')}.` })
const boolean = (name, label) => ({ name, label, type: 'boolean' })
const select = (name, label, values, extra = {}) => ({
  name,
  label,
  type: 'select',
  ...extra,
  options: { values, ...extra.options },
})
const object = (name, label, fields) => ({ name, label, type: 'object', fields })
const list = (field, summary) => ({
  ...field,
  list: summary ? { collapsible: { collapsed: true, summary } } : true,
})
const readonly = (field) => ({ ...field, readonly: true })
const hidden = (field) => ({ ...field, hidden: true })

const HIGHLIGHT_HINT =
  'Wrap words in *asterisks* to show them in the accent colour. Write {dot} right after a word to put the brand dot there (otherwise it follows the first word). In page titles, {logo} shows the BOTZ logo.'
const heading = (name = 'heading', label = 'Heading') =>
  text(name, label, { description: HIGHLIGHT_HINT })
const link = (name, label) => ({ name, label, component: 'link' })
const button = (name, label) => ({ name, label, component: 'button' })

const SLUG_PATTERN = {
  regex: '^[a-z0-9]+(-[a-z0-9]+)*$',
  message: 'Lowercase Latin letters, digits and hyphens only.',
}

const MARKDOWN_HINT =
  'New paragraph: an empty line. ## Subheading, **bold**, *italic*, [link text](https://…), ' +
  'lines starting with "- " or "1. " for lists, "> " for a highlighted quote, ' +
  '![description](images/picture.webp) for a picture.'

const peopleKeys = readContent('people.json').people.map((person) => person.key)

/** A page's or article's address in each language (js/lib/urls.js), e.g. ru/uslugi/. */
const address = (description) => ({
  name: 'path',
  label: 'Address in each language',
  description:
    `${description} Lowercase Latin letters, digits and hyphens, written the way people search ` +
    '(Armenian and Russian in Latin letters). Changing a published address breaks links to it.',
  type: 'object',
  fields: LANGUAGES.map((language) =>
    string(language, LANGUAGE_NAMES[language], { pattern: SLUG_PATTERN }),
  ),
})

/** Section placement decided by the developer (anchor, background, width): kept, not shown. */
const layout = [
  hidden(string('id', 'Anchor')),
  hidden(string('background', 'Background')),
  hidden(string('width', 'Width')),
]

/* ---------- page sections ---------- */

const sectionBlocks = [
  {
    name: 'hero',
    label: 'Page title',
    fields: [
      heading(),
      text('subheading', 'Subheading', { long: true }),
      list(button('buttons', 'Buttons'), '{label.en}'),
      list(
        text('facts', 'Short facts', {
          description: 'Home page only: a few words each, shown in a row under the buttons.',
        }),
      ),
      select('snapshots', 'Founder photos', peopleKeys, {
        description: 'Shown beside the title as instant photos with name and role (About page).',
        options: { multiple: true },
      }),
      list(
        object('scenes', 'Photos, one per service', [
          text('label', 'Service, in a word'),
          text('caption', 'Line under the photo'),
          string('href', 'The line opens'),
          text('image', 'Photo', {
            description:
              'Name of the photo files in images/hero (name.avif and name.webp). It can differ ' +
              'by language.',
          }),
        ]),
        '{label.en}',
      ),
      hidden(string('variant', 'Variant')),
      ...layout,
    ],
  },
  {
    name: 'sign',
    label: 'Statement that lights up',
    fields: [
      text('title', 'Headline', {
        long: true,
        description: 'Large words that light up one by one on scrolling. Each line stays a line.',
      }),
      text('tagline', 'Tagline', {
        long: true,
        description: 'Shown under it, in the accent colour.',
      }),
      ...layout,
    ],
  },
  {
    name: 'profile',
    label: "Founder's page title (photo, name and story)",
    fields: [
      // The photo, name, role and story come from Founders (people.json).
      select('person', 'Founder', peopleKeys),
      list(button('buttons', 'Buttons'), '{label.en}'),
      ...layout,
    ],
  },
  {
    name: 'split',
    label: 'Statement with key points',
    fields: [
      heading('statement', 'Statement'),
      text('body', 'Text', { long: true }),
      text('sheetTitle', 'Label above the points', {
        description: 'Only where the points are shown as a signed sheet (Services: Why BOTZ).',
      }),
      list(
        object('points', 'Key points', [
          text('title', 'Title'),
          text('text', 'Text', { long: true }),
        ]),
        '{title.en}',
      ),
      hidden(string('variant', 'Variant')),
      ...layout,
    ],
  },
  {
    name: 'services',
    label: 'Services',
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      list(
        object('items', 'Services', [
          text('title', 'Title'),
          // Shows the founder(s) who handle this service (from Founders).
          select('service', 'Service', INQUIRY_SERVICES),
          list(text('highlights', 'What it includes')),
          number('priceFrom', 'Price "from" (AMD)', {
            description: 'Leave empty to show the lowest price on the price list.',
          }),
          link('link', 'Link'),
        ]),
        '{title.en}',
      ),
      ...layout,
    ],
  },
  {
    name: 'serviceDetail',
    label: 'Service explained',
    fields: [
      heading('title', 'Service name'),
      select('service', 'Service (shows who handles it)', INQUIRY_SERVICES),
      text('problem', 'What it solves', { long: true }),
      text('approach', 'How we work', { long: true }),
      list(text('deliverables', 'What we do')),
      link('link', 'Link (e.g. to its prices)'),
      ...layout,
    ],
  },
  {
    name: 'comparison',
    label: 'Price comparison table',
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      select('categories', 'Package groups', PACKAGE_CATEGORIES, { options: { multiple: true } }),
      ...layout,
    ],
  },
  {
    name: 'team',
    label: 'Team',
    fields: [
      // The people themselves come from Founders (people.json).
      heading(),
      text('intro', 'Intro', { long: true }),
      link('link', 'Link under the cards'),
      hidden(string('variant', 'Variant')),
      ...layout,
    ],
  },
  {
    name: 'work',
    label: 'Our work',
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      list(
        object('items', 'Clients', [
          text('client', 'Client'),
          text('service', 'Service, in a few words'),
          text('goal', 'The goal', { long: true }),
          text('result', 'The result', { long: true }),
          link('link', 'Link'),
          list(
            object('reels', 'Reels', [
              string('image', 'Picture', {
                description:
                  'A frame of the Reel (9:16): name of the files in images/work (name.avif and ' +
                  'name.webp).',
              }),
              string('href', 'Opens'),
              text('alt', 'What it shows (read aloud to blind visitors)'),
            ]),
            '{image}',
          ),
        ]),
        '{client.en}',
      ),
      ...layout,
    ],
  },
  {
    name: 'samples',
    label: 'Sample PDFs',
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      list(
        object('items', 'Samples', [
          text('title', 'Title'),
          text('text', 'Text', { long: true }),
          { name: 'file', label: 'PDF', type: 'file', options: { media: 'downloads' } },
        ]),
        '{title.en}',
      ),
      ...layout,
    ],
  },
  {
    name: 'finder',
    label: 'Package finder',
    fields: [heading(), text('intro', 'Intro', { long: true }), ...layout],
  },
  {
    name: 'packagePreview',
    label: 'Price overview',
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      select('categories', 'Package groups', PACKAGE_CATEGORIES, { options: { multiple: true } }),
      contractLength('duration', 'Contract length shown (months)'),
      button('link', 'Button'),
      boolean('showGuideLink', 'Show the package finder link'),
      ...layout,
    ],
  },
  {
    name: 'servicePackages',
    label: 'Advantages and packages (linked to the prices page)',
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      list(
        object('advantages', 'Advantages', [
          text('title', 'Title'),
          text('text', 'Text', { long: true }),
        ]),
        '{title.en}',
      ),
      heading('packagesHeading', 'Packages heading'),
      select('category', 'Package group (each links to its price)', PACKAGE_CATEGORIES),
      ...layout,
    ],
  },
  {
    name: 'process',
    label: 'Process steps',
    fields: [
      heading(),
      list(
        object('steps', 'Steps', [text('title', 'Title'), text('text', 'Text', { long: true })]),
        '{title.en}',
      ),
      ...layout,
    ],
  },
  {
    name: 'faq',
    label: 'Questions & answers',
    fields: [
      heading(),
      list(
        object('items', 'Questions', [
          text('question', 'Question'),
          text('answer', 'Answer', { long: true }),
          boolean('openByDefault', 'Open by default'),
        ]),
        '{question.en}',
      ),
      link('link', 'Link to more questions'),
      ...layout,
    ],
  },
  {
    name: 'contact',
    label: 'Contact & inquiry form',
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      select('service', 'Service preselected in the form', INQUIRY_SERVICES),
      ...layout,
    ],
  },
  {
    name: 'pricing',
    label: 'Pricing tool',
    fields: [
      heading(),
      select('defaultCategory', 'Package group shown first', PACKAGE_CATEGORIES),
      contractLength('defaultDuration', 'Contract length selected first (months)'),
      boolean('lockCategory', 'Show only this package group'),
      boolean('showAddons', 'Show add-ons'),
      ...layout,
    ],
  },
  {
    name: 'blogList',
    label: 'Blog articles',
    // The articles themselves are edited under Blog articles.
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      list(
        string('posts', 'Article id', {
          description:
            'Only on pages other than the blog: the articles to show, by their id (e.g. ' +
            'what-is-smm). Leave empty to list all articles.',
          pattern: SLUG_PATTERN,
        }),
      ),
      ...layout,
    ],
  },
  {
    name: 'cta',
    label: 'Call to action',
    fields: [
      heading(),
      text('text', 'Text', { long: true }),
      list(button('buttons', 'Buttons'), '{label.en}'),
      ...layout,
    ],
  },
  {
    name: 'audit',
    label: 'Free audit request',
    // The form's own texts are under Interface texts → form.
    fields: [
      heading(),
      text('intro', 'Intro', { long: true }),
      list(text('checks', 'What we look at')),
      text('promise', 'What the visitor gets', { long: true }),
      ...layout,
    ],
  },
]

const PAGE_LABELS = {
  home: 'Home',
  services: 'Services',
  smm: 'Services: SMM',
  seo: 'Services: SEO',
  website: 'Services: Website development',
  pricing: 'Pricing',
  audit: 'Free audit',
  about: 'About',
  mariam: 'About: Mariam',
  edgar: 'About: Edgar',
  blog: 'Blog',
  contact: 'Contact',
}

const pageEntry = (key) => ({
  name: `page-${key}`,
  label: PAGE_LABELS[key],
  type: 'file',
  path: `${CONTENT}/pages/${key}.json`,
  format: 'json',
  fields: [
    // The home page is the site's own address in each language.
    key !== 'home' &&
      address('The page is at <address>/ in Armenian, ru/<address>/ and en/<address>/.'),
    object('meta', 'Search engines & browser tab', [
      text('title', 'Page title'),
      text('description', 'Description', { long: true }),
    ]),
    { name: 'sections', label: 'Sections', component: 'sections' },
  ].filter(Boolean),
})

/* ---------- site-wide content ---------- */

/** "3 months"; the longest length also covers longer contracts: "6+ months". */
const lengthLabel = (months) =>
  months === CONTRACT_LENGTHS.at(-1) ? `${months}+ months` : `${months} months`

const packageKeys = readContent('catalog.json').packages.map((pkg) => pkg.key)

const catalogEntry = {
  name: 'catalog',
  label: 'Packages & prices',
  description: 'Prices in AMD. Leave a contract length empty if the package is not offered for it.',
  type: 'file',
  path: `${CONTENT}/catalog.json`,
  format: 'json',
  fields: [
    list(
      object('packages', 'Packages', [
        readonly(string('key', 'Key')),
        readonly(select('category', 'Group', PACKAGE_CATEGORIES)),
        text('name', 'Name'),
        text('tagline', 'Tagline'),
        list(text('includes', "What's included")),
        text('note', 'Note under the list', { long: true }),
        boolean('recommended', 'Recommended'),
        object(
          'prices',
          'Monthly price by contract length',
          CONTRACT_LENGTHS.map((months) => number(`m${months}`, lengthLabel(months))),
        ),
        number('oneTimePrice', 'One-time price (websites, Launch Month, Maps Setup)'),
        readonly(
          select('components', 'Combines (bundles)', packageKeys, { options: { multiple: true } }),
        ),
        select('contact', 'Contact person', [...peopleKeys, 'either']),
      ]),
      '{name.en}',
    ),
    list(
      object('addons', 'Add-ons', [
        readonly(string('key', 'Key')),
        text('name', 'Name'),
        number('price', 'Price'),
        boolean('priceIsFrom', 'Price is a minimum ("from")'),
        boolean('perMonth', 'Paid every month (e.g. ads management)'),
        number('units', 'Items in the bundle'),
        select('contact', 'Contact person', peopleKeys),
      ]),
      '{name.en}',
    ),
  ],
}

const finderEntry = {
  name: 'finder',
  label: 'Package finder',
  type: 'file',
  path: `${CONTENT}/finder.json`,
  format: 'json',
  fields: [
    list(
      object('questions', 'Questions', [
        readonly(string('key', 'Key')),
        readonly(string('role', 'Role')),
        text('label', 'Question'),
        text('help', 'Help text'),
        list(
          object('options', 'Answers', [
            readonly(string('value', 'Value')),
            text('label', 'Answer'),
            number('budgetMax', 'Budget limit (AMD)'),
            number('months', 'Months'),
          ]),
          '{label.en}',
        ),
      ]),
      '{label.en}',
    ),
    list(
      object('rules', 'Scoring rules', [
        readonly(string('key', 'Key')),
        select('packageKey', 'Package', packageKeys),
        number('points', 'Points'),
        list(
          object('when', 'When the answers are', [
            string('question', 'Question key'),
            list(string('values', 'Answer values')),
          ]),
        ),
        text('reason', 'Reason shown to the visitor', { long: true }),
      ]),
      '{key}',
    ),
  ],
}

const siteEntry = {
  name: 'site',
  label: 'Contact details',
  type: 'file',
  path: `${CONTENT}/site.json`,
  format: 'json',
  fields: [
    string('url', 'Website address', {
      description:
        'The address the site is published at, ending with "/". Search engines are given this ' +
        'address (sitemap, canonical links); change it when the site moves to its own domain.',
      pattern: '^https://[^\\s]+/$',
    }),
    text('name', 'Agency name'),
    text('titleSuffix', 'Browser tab suffix'),
    text('description', 'Default description', { long: true }),
    string('phoneDisplay', 'Phone (as shown)'),
    string('phoneE164', 'Phone (international, no spaces)', { pattern: '^\\+[0-9]{8,15}$' }),
    string('whatsapp', 'WhatsApp number (digits only)', { pattern: '^[0-9]{8,15}$' }),
    string('email', 'Public email'),
    string('formsparkFormId', 'Inquiry form: Formspark form id', {
      description:
        'Inquiries are emailed through Formspark to the inbox set in that form ' +
        '(dashboard.formspark.io). The id is the end of the form’s address, ' +
        'https://submit-form.com/…, and is public by design.',
      pattern: { regex: '^[A-Za-z0-9_-]+$', message: 'Only the id, not the whole address.' },
    }),
    text('location', 'City'),
    text('streetAddress', 'Street address (optional)', {
      description:
        'Street and building, e.g. "Abovyan 10". Shown to search engines, not on the page; ' +
        'it should match your Google Business Profile exactly.',
    }),
    string('postalCode', 'Postal code (optional)'),
    text('hours', 'Working hours'),
    string('openingHours', 'Working hours for search engines', {
      description:
        'The same hours in the format Google reads: days Mo Tu We Th Fr Sa Su, e.g. ' +
        '"Mo-Fr 10:00-19:00" or "Mo-Fr 10:00-19:00, Sa 11:00-16:00".',
    }),
    list(
      object('social', 'Social media', [
        select('network', 'Network', SOCIAL_NETWORKS),
        string('url', 'Page link', { description: 'Leave empty until the page is open.' }),
      ]),
      '{network}',
    ),
    string('ga4Id', 'Google Analytics 4 measurement id (optional)', {
      description:
        'From GA4 → Admin → Data streams, like G-ABC123XYZ. Counts visits, form inquiries ' +
        '(generate_lead) and WhatsApp, phone and email taps (contact). Empty: no analytics.',
      pattern: {
        regex: '^G-[A-Z0-9]+$',
        message: 'Starts with G-, then capital letters or digits.',
      },
    }),
    string('hubspotPortalId', 'HubSpot account id (optional)', {
      description:
        'HubSpot → your account menu (top right): the number shown as Account ID. With the form ' +
        'id below, every inquiry is also added to HubSpot as a contact. Empty: email only.',
      pattern: { regex: '^[0-9]+$', message: 'Digits only.' },
    }),
    string('hubspotFormId', 'HubSpot form id (optional)', {
      description:
        'HubSpot → Marketing → Forms → your website form → Share: the id in its embed code, ' +
        'like 1a2b3c4d-1234-5678-9abc-1234567890ab.',
      pattern: {
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
        message: 'The form id: 8-4-4-4-12 letters a–f and digits.',
      },
    }),
    string('googleVerification', 'Google Search Console verification code (optional)', {
      description:
        'Search Console → Add property → URL prefix → HTML tag: only the content="…" part.',
    }),
    string('yandexVerification', 'Yandex Webmaster verification code (optional)', {
      description: 'Yandex Webmaster → Add site → Meta tag: only the content="…" part.',
    }),
    string('bingVerification', 'Bing Webmaster Tools verification code (optional)', {
      description: 'Bing Webmaster Tools → Add site → HTML meta tag: only the content="…" part.',
    }),
  ],
}

const peopleEntry = {
  name: 'people',
  label: 'Founders',
  type: 'file',
  path: `${CONTENT}/people.json`,
  format: 'json',
  fields: [
    list(
      object('people', 'People', [
        readonly(string('key', 'Key')),
        text('name', 'Name'),
        text('role', 'Role'),
        text('bio', 'Short bio (About page)', { long: true }),
        text('about', 'Full story (own page)', { long: true, description: MARKDOWN_HINT }),
        string('page', 'Own page', {
          description: 'The page file, e.g. mariam.html. The cards on Home and About link to it.',
        }),
        {
          name: 'photo',
          label: 'Photo (square works best; WebP or JPEG)',
          type: 'image',
          options: { media: 'images' },
        },
        {
          name: 'photoAvif',
          label: 'Same photo as AVIF (optional, smaller)',
          type: 'image',
          options: { media: 'images' },
        },
        select('services', 'Handles inquiries about', INQUIRY_SERVICES, {
          options: { multiple: true },
        }),
        list(
          string('profiles', 'Profile links', {
            description:
              'LinkedIn and other professional profiles. Tell search engines who stands ' +
              'behind the work (not shown on the page).',
          }),
        ),
      ]),
      '{name.en}',
    ),
  ],
}

const navigationEntry = {
  name: 'navigation',
  label: 'Menu & footer',
  type: 'file',
  path: `${CONTENT}/navigation.json`,
  format: 'json',
  fields: [
    text('home', 'Name of the home page', {
      description:
        'In the breadcrumbs search engines show ("Home › Pricing"); the logo leads home.',
    }),
    list(
      object('header', 'Menu', [
        text('label', 'Label'),
        string('href', 'Link', { description: 'Leave empty for a group with a submenu.' }),
        list(link('children', 'Submenu links'), '{label.en}'),
      ]),
      '{label.en}',
    ),
    button('cta', 'Menu button'),
    text('footerTagline', 'Footer line under the logo'),
    list(
      object('footerColumns', 'Footer columns', [
        text('title', 'Title'),
        list(link('links', 'Links'), '{label.en}'),
      ]),
      '{title.en}',
    ),
    text('footerNote', 'Footer note', { long: true }),
  ],
}

/** "successTitle" → "Success title", "cat_smm" → "Cat smm" */
const humanize = (key) => {
  const words = key
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const interfaceEntry = {
  name: 'interface',
  label: 'Buttons & labels',
  description:
    'Short texts used across the site. {name}-style placeholders are filled in automatically: keep them.',
  type: 'file',
  path: `${CONTENT}/ui.json`,
  format: 'json',
  fields: Object.entries(readContent('ui.json')).map(([group, strings]) =>
    object(
      group,
      humanize(group),
      Object.keys(strings).map((key) => text(key, humanize(key))),
    ),
  ),
}

const lampTipsEntry = {
  name: 'lampTips',
  label: 'Hidden tips',
  description:
    'Marketing tips shown one by one when a visitor keeps clicking the light / dark switch (10 clicks and more).',
  type: 'file',
  path: `${CONTENT}/lamp-tips.json`,
  format: 'json',
  fields: [list(text('tips', 'Tip', { long: true }), '{en}')],
}

/** One file per article in content/posts, named after its address. */
const postsEntry = {
  name: 'posts',
  label: 'Blog articles',
  description:
    'Every article needs its title, description and text in all three languages. An article ' +
    'dated in the future appears on that day.',
  type: 'collection',
  path: `${CONTENT}/posts`,
  format: 'json',
  filename: '{fields.slug}.json',
  view: {
    fields: ['title.en', 'date', 'author'],
    primary: 'title.en',
    sort: ['date'],
    default: { sort: 'date', order: 'desc' },
  },
  fields: [
    string('slug', 'Article id', {
      required: true,
      description:
        'Names the article file; lowercase Latin letters, digits and hyphens, e.g. ' +
        'google-business-profile. Do not change it once published.',
      pattern: SLUG_PATTERN,
    }),
    address('The article is at blog/<address>/ in Armenian, ru/blog/<address>/ and en/blog/…'),
    { name: 'date', label: 'Date', type: 'date', required: true },
    select('author', 'Author', peopleKeys),
    {
      name: 'cover',
      label: 'Cover (16:9, e.g. 1600×900; JPEG, also shown when the article is shared)',
      type: 'image',
      options: { media: 'images' },
    },
    {
      name: 'coverWebp',
      label: 'Same cover as WebP (optional, smaller)',
      type: 'image',
      options: { media: 'images' },
    },
    {
      name: 'coverAvif',
      label: 'Same cover as AVIF (optional, smallest)',
      type: 'image',
      options: { media: 'images' },
    },
    text('coverAlt', 'Cover description (for screen readers and search engines)'),
    text('title', 'Title'),
    text('description', 'Short description (blog list and search results)', { long: true }),
    text('body', 'Text', { long: true, description: MARKDOWN_HINT }),
  ],
}

/* ---------- configuration ---------- */

const languageFields = (type) =>
  LANGUAGES.map((language) => ({ name: language, label: LANGUAGE_NAMES[language], type }))

export const pagesConfig = {
  media: [
    { name: 'images', label: 'Images', input: 'site/public/images', output: 'images' },
    {
      name: 'downloads',
      label: 'Sample PDFs',
      input: 'site/public/downloads',
      output: 'downloads',
      categories: ['document'],
    },
  ],
  components: {
    // Every page is a list of sections; `type` says which kind each one is.
    sections: { type: 'block', blockKey: 'type', list: true, blocks: sectionBlocks },
    line: { type: 'object', fields: languageFields('string') },
    paragraph: { type: 'object', fields: languageFields('text') },
    link: {
      type: 'object',
      fields: [text('label', 'Label'), string('href', 'Link (e.g. pricing.html or #contact)')],
    },
    button: {
      type: 'object',
      fields: [
        text('label', 'Label'),
        string('href', 'Link (e.g. pricing.html or #contact)'),
        select('style', 'Style', ['primary', 'secondary']),
        text('note', 'Message to prefill in the contact form (optional)', { long: true }),
      ],
    },
  },
  content: [
    { name: 'pages', label: 'Pages', type: 'group', items: PAGES.map(pageEntry) },
    postsEntry,
    catalogEntry,
    finderEntry,
    siteEntry,
    peopleEntry,
    navigationEntry,
    interfaceEntry,
    lampTipsEntry,
  ],
}
