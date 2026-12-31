import { SITE, RELEASE, METRICS, VERIFICATION, FACTS } from './data/facts.mjs';
import { FAQ } from './data/faq.mjs';

export function personLd() {
  return {
    '@type': 'Person',
    '@id': `${SITE.origin}/#maintainer`,
    name: SITE.author,
    url: SITE.authorUrl,
    sameAs: [SITE.authorUrl],
    jobTitle: 'Maintainer'
  };
}

export function webSiteLd() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE.origin}/#website`,
    name: 'Cove',
    alternateName: 'Cove New Tab',
    url: `${SITE.origin}/`,
    description:
      'Official website for Cove, a calm, local-first, open-source browser new tab extension with curated reading, an offline reader, and focus tools.',
    inLanguage: 'en',
    publisher: { '@id': `${SITE.origin}/#maintainer` },
    copyrightYear: 2027,
    copyrightHolder: { '@id': `${SITE.origin}/#maintainer` }
  };
}

export function softwareApplicationLd() {
  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE.origin}/#software`,
    name: 'Cove',
    alternateName: 'Cove New Tab',
    softwareVersion: RELEASE.version,
    version: RELEASE.version,
    releaseNotes: SITE.changelog,
    dateModified: RELEASE.date,
    datePublished: '2026-10-27',
    description:
      'A calm, local-first Manifest V3 new tab that combines a workspace, 11 curated RSS feeds plus 3 keyless APIs, an offline article reader with Library and tags, a Pomodoro timer with Focus Review, procedural focus audio, optional off-by-default Cove Mind, and the separate offline Cove Everywhere PWA companion. No account, no analytics, no Cove server.',
    applicationCategory: 'BrowserApplication',
    applicationSubCategory: 'New tab extension',
    operatingSystem: 'Chrome, Brave, Arc, Edge, Firefox 140+, Zen',
    url: `${SITE.origin}/`,
    downloadUrl: `${SITE.latestRelease}`,
    installUrl: `${SITE.origin}/install/`,
    codeRepository: SITE.repo,
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock'
    },
    author: { '@id': `${SITE.origin}/#maintainer` },
    publisher: { '@id': `${SITE.origin}/#maintainer` },
    copyrightHolder: { '@id': `${SITE.origin}/#maintainer` },
    copyrightYear: 2027,
    copyrightNotice: `Copyright ${RELEASE.copyright} DevAnimecx & Cove Contributors`,
    sameAs: [SITE.repo, SITE.latestRelease],
    screenshot: [
      `${SITE.origin}/assets/img/screenshots/newtab-dark.png`,
      `${SITE.origin}/assets/img/screenshots/discover.png`,
      `${SITE.origin}/assets/img/screenshots/focus.png`,
      `${SITE.origin}/assets/img/screenshots/sound-sanctuary.png`,
      `${SITE.origin}/assets/img/screenshots/settings-studio.png`,
      `${SITE.origin}/assets/img/screenshots/newtab-light.png`
    ],
    featureList: [
      `Five calm new-tab stages with a Bento workspace, including the Stillwater reduced-chrome home stage (Cove ${RELEASE.version} Horizon)`,
      'Local Rooms (Plan, Read, and Write starters, up to 12) that remember visible cards, Quick Access groups, atmosphere, and Focus Sound mix',
      'Layout 2.0 per-card column and row spans with Airy, Balanced, and Compact density',
      'Named local Worlds (five read-only starters plus up to 12 custom) and a lazy Studio Gallery for bundled 4K scenes and optics',
      'Workspace-aware tab triage with an Updates filter, per-window colored domain grouping, and scoped, editable, restorable tab sessions',
      'Quick Capture inbox for local tasks, notes, and links, with inline palette capture and a Capture to Cove context menu',
      'Sidekick read-only local briefing of Room, focus, inbox, reading, notes, workspace, and sessions',
      'Focus Review rolling seven-day summary with per-session reflection notes, repeat sprint, and deletable completed sessions',
      'Explainable, dismissible Focus Sound suggestions, four modulation modes, and six procedural textures including Deep Brown Noise',
      'Library merging Read Later with cached Discover articles, full-text search with snippets, local tags, unread filter, standalone HTML export, print, and local removal',
      'Reader typography controls (serif or sans, three text sizes, Glass, Paper, or Night tones), print, and standalone HTML export',
      'Optional, off-by-default Cove Mind AI bridge using a user-configured OpenAI-compatible endpoint, session-only API key, untrusted source wrapping, and confirmed note writes',
      'Welcome to Cove first-run onboarding with per-feature network switches and replay',
      'Separate installable offline Cove Everywhere PWA companion for Read Later, Notes, Quick Capture, and CoveFullExport JSON continuity, with no extension APIs or network calls',
      'Cove Discover with 11 curated RSS feeds, 3 keyless APIs, custom feeds, and on-device ranking with an 18-hour freshness half-life',
      'Offline article reader with up to 120 cached full articles in IndexedDB',
      'Pomodoro timer and declarativeNetRequest site blocker',
      'Eight local 4K wallpapers, five accent presets, four font pairings, and Smoked Dark, Frosted Light, or auto themes',
      'Twelve-section Settings Studio including Cove Mind, Privacy and Feeds, and Backup and Updates',
      'JSON backup export/import (backup schema v8) with validated schemas and migrations (settings schema v11)',
      'Five interface languages with English fallback',
      'Redesigned single-column side dock with a lazy-loaded Cove tools panel, and split runtime budgets enforced in CI'
    ],
    softwareRequirements: 'Chrome, Brave, Arc, Edge, Firefox 140+, or Zen Browser; Node.js 22.18+ for source builds',
    privacyPolicy: SITE.privacyPolicy,
    securityPolicy: SITE.securityPolicy
  };
}

export function faqPageLd(questions = FAQ) {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE.origin}/faq/#faq`,
    url: `${SITE.origin}/faq/`,
    name: 'Cove FAQ — frequent questions and direct answers',
    inLanguage: 'en',
    isPartOf: { '@id': `${SITE.origin}/#website` },
    mainEntity: questions.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a }
    }))
  };
}

export function breadcrumbLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE.origin}/${item.path}`
    }))
  };
}

export function webPageLd({ path, name, description, type = 'WebPage', image, dateModified = RELEASE.date }) {
  const url = `${SITE.origin}/${path}`;
  const data = {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: 'en',
    isPartOf: { '@id': `${SITE.origin}/#website` },
    about: { '@id': `${SITE.origin}/#software` },
    author: { '@id': `${SITE.origin}/#maintainer` },
    publisher: { '@id': `${SITE.origin}/#maintainer` },
    dateModified
  };
  if (image) data.primaryImageOfPage = { '@type': 'ImageObject', url: image };
  return data;
}

export function installHowToLd() {
  return {
    '@type': 'HowTo',
    '@id': `${SITE.origin}/install/#howto-chromium`,
    name: 'How to install Cove for Chrome, Brave, Arc, or Edge',
    description:
      'Manually install the Cove 1.0.0 Manifest V3 new tab extension from the official ZIP archive using Load unpacked.',
    totalTime: 'PT2M',
    tool: [{ '@type': 'HowToTool', name: 'Chrome, Brave, Arc, or Edge' }],
    supply: [{ '@type': 'HowToSupply', name: 'Cove Chrome MV3 ZIP archive' }],
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Download and unzip',
        text: 'Download the Chrome MV3 ZIP archive and unzip it into a permanent folder such as Cove-Extension.',
        url: `${SITE.origin}/install/#step-1`
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Open your browser extensions page',
        text: 'Open chrome://extensions (or brave://extensions, arc://extensions, edge://extensions).',
        url: `${SITE.origin}/install/#step-2`
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Enable Developer mode',
        text: 'Turn on the Developer mode switch on the extensions page.',
        url: `${SITE.origin}/install/#step-3`
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Load the unpacked extension',
        text: 'Choose Load unpacked and select the unzipped Cove-Extension folder that contains manifest.json.',
        url: `${SITE.origin}/install/#step-4`
      },
      {
        '@type': 'HowToStep',
        position: 5,
        name: 'Open a new tab',
        text: 'Open a new tab, confirm the Welcome to Cove tour, and choose which network features you want.',
        url: `${SITE.origin}/install/#step-5`
      }
    ]
  };
}

/** Full site graph, also written to assets/seo/structured-data.json. */
export function buildStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@graph': [webSiteLd(), personLd(), softwareApplicationLd(), faqPageLd()]
  };
}

export { FAQ, FACTS, METRICS, VERIFICATION, RELEASE, SITE };
