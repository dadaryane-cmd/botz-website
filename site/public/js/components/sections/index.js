/** Section `type` (as used in content/pages) → render function. */
import { renderStatement } from '../statement.js'
import { renderAudit } from './audit.js'
import { renderBlogList } from './blog-list.js'
import { renderComparison } from './comparison.js'
import { renderContact } from './contact.js'
import { renderCta } from './cta.js'
import { renderFaq } from './faq.js'
import { renderFinder } from './finder.js'
import { renderHero } from './hero.js'
import { renderPackagePreview } from './package-preview.js'
import { renderPricing } from './pricing.js'
import { renderProcess } from './process.js'
import { renderProfile } from './profile.js'
import { renderSamples } from './samples.js'
import { renderServiceDetail } from './service-detail.js'
import { renderServicePackages } from './service-packages.js'
import { renderServices } from './services.js'
import { renderSplit } from './split.js'
import { renderTeam } from './team.js'
import { renderWork } from './work.js'

const renderers = {
  audit: renderAudit,
  blogList: renderBlogList,
  comparison: renderComparison,
  contact: renderContact,
  cta: renderCta,
  faq: renderFaq,
  finder: renderFinder,
  hero: renderHero,
  packagePreview: renderPackagePreview,
  pricing: renderPricing,
  process: renderProcess,
  profile: renderProfile,
  samples: renderSamples,
  serviceDetail: renderServiceDetail,
  servicePackages: renderServicePackages,
  services: renderServices,
  sign: renderStatement,
  split: renderSplit,
  team: renderTeam,
  work: renderWork,
}

export function renderSection(config) {
  const render = renderers[config.type]
  if (!render) {
    console.warn(`Unknown section type "${config.type}"`)
    return null
  }
  return render(config)
}
