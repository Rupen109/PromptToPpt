import { firstFit } from './text-fit'

/**
 * How a template page is named for search (SEO audit #19, 2026-12-10; research in docs/seo/template-keywords-2026-12-10.md). People search for the TOPIC of a deck ("annual review
 * presentation template", "technology radar template", "quarterly business review"), not for a design's own name ("Ledger"). Search results already agree: the template pages Google
 * shows us are the ones whose name is a topic. So a template that is named for a topic leads its title, heading and description with that topic's search phrase; a template with only a
 * style name ("Orbit", "Blue Haze") keeps its name and adds its category's phrase. "Free" is only ever said of a template that is free. Nothing here promises a download or a Google
 * Slides file: the editor works in the browser and paid plans export PowerPoint and PDF (the details table says so).
 */

/** the phrase people type for each template named for a topic, in the form it is searched ("Technology Radar", not "Tech Radar"); keyed by template id */
export const SEARCH_PHRASE: Record<string, string> = {
  // round 11 (2026-12-17): the ten free-download templates, each named for what its sample deck is
  'pitch-seedling': 'Startup Pitch Deck', 'sales-deal-flow': 'Quarterly Pipeline Review', 'marketing-campaign-burst': 'Brand Campaign Plan', 'strategy-north-star': 'Company Vision and Strategy',
  'product-feature-drop': 'Product Feature Launch', 'tech-circuit': 'Technical Presentation', 'reports-quarterly-clean': 'Quarterly Business Review Report', 'education-chalk-talk': 'School Lesson',
  'case-studies-turnaround': 'Operations Case Study', 'team-team-huddle': 'New Employee Onboarding',
  // round 12 (2026-12-18): two more free-download templates for students
  'education-thesis-ready': 'Thesis Presentation', 'education-project-day': 'Final Year Project',
  // round 15 (2026-12-18): business and personal templates (two of them free downloads)
  'strategy-business-plan': 'Business Plan Presentation', 'strategy-company-profile': 'Company Profile Presentation', 'case-studies-about-me': 'Self Introduction Presentation', 'case-studies-resume-deck': 'Resume Presentation',
  // round 13 (2026-12-18): Medical & healthcare, in Reports (Case Rounds is a free download)
  'reports-case-rounds': 'Medical Case Presentation', 'reports-health-camp': 'Healthcare Presentation', 'reports-ward-notes': 'Nursing Presentation', 'reports-clinical-trial': 'Clinical Research Presentation',
  // round 14 (2026-12-18): festivals and celebrations (India first), in Team & HR
  'team-festival-of-lights': 'Diwali Presentation', 'team-tricolour': 'Republic Day Presentation', 'team-year-end': 'Christmas and New Year Presentation', 'team-farewell': 'Farewell Presentation',
  // Pitch & Investors
  'pitch-seed-round': 'Seed Round Pitch Deck', 'pitch-series-a': 'Series A Pitch Deck', 'pitch-founder-story': 'Founder Story Pitch Deck', 'pitch-term-sheet': 'Term Sheet Presentation',
  'pitch-investor-letter': 'Investor Update', 'pitch-demo-day': 'Demo Day Pitch Deck', 'pitch-series-b-noir': 'Series B Pitch Deck', 'pitch-founder-memo': 'Founder Memo',
  'pitch-data-room': 'Investor Data Room', 'pitch-raise': 'Investor Pitch Deck', 'pitch-deep-tech': 'Deep Tech Pitch Deck', 'pitch-impact-fund': 'Impact Fund Pitch Deck',
  'pitch-climate-stripes': 'Climate Tech Pitch Deck', 'pitch-ivory-edge': 'Investor Business Case',
  // Sales & Proposals
  'sales-pipeline': 'Sales Pipeline Review', 'sales-proposal-pro': 'Business Proposal', 'sales-quota-crusher': 'Sales Quota Review', 'sales-discovery-call': 'Discovery Call',
  'sales-value-prop': 'Value Proposition', 'sales-win-room': 'Deal Review', 'sales-account-plan': 'Account Plan', 'sales-pricing-playbook': 'Pricing Strategy', 'sales-renewal-review': 'Renewal Review',
  'sales-sales-kickoff': 'Sales Kickoff', 'sales-proposal-letter': 'Sales Proposal Letter', 'sales-deal-desk': 'Deal Desk', 'sales-closing-room': 'Sales Negotiation', 'sales-clear-proposal': 'Client Proposal',
  'sales-deal-memo': 'Deal Memo', 'sales-proposal-brief': 'Project Proposal', 'sales-close-plan': 'Mutual Close Plan', 'sales-quote-pad': 'Quote and Estimate', 'sales-deal-radar': 'Deal Pipeline Radar',
  'sales-leaderboard': 'Sales Leaderboard', 'sales-business-case': 'Business Case', 'sales-quota-line': 'Quarterly Sales Review', 'sales-battlecard': 'Competitive Battlecard',
  'sales-territory-map': 'Sales Territory Plan', 'sales-monthly-pulse': 'Monthly Sales Report', 'sales-product-showcase': 'Product Sales Pitch', 'sales-revenue-engine': 'Sales Strategy Plan', 'sales-ramp-plan': 'Sales Onboarding Plan',
  // Marketing & Campaigns
  'marketing-campaign-pop': 'Campaign Report', 'marketing-brand-pulse': 'Brand Health Report', 'marketing-launch-day': 'Marketing Launch Plan', 'marketing-social-spark': 'Social Media Campaign Report',
  'marketing-funnel-vision': 'Marketing Funnel Report', 'marketing-content-calendar': 'Content Calendar', 'marketing-growth-loop': 'Growth Marketing Plan', 'marketing-ad-review': 'Ad Performance Review',
  'marketing-seo-sprint': 'SEO Audit', 'marketing-creative-brief': 'Creative Brief', 'marketing-brand-story': 'Brand Story', 'marketing-influencer-kit': 'Influencer Media Kit',
  'marketing-editorial-calendar': 'Editorial Calendar', 'marketing-campaign-brief': 'Campaign Brief', 'marketing-launch-memo': 'Launch Memo', 'marketing-brand-book': 'Brand Guidelines',
  'marketing-media-kit': 'Media Kit', 'marketing-moodboard': 'Moodboard', 'marketing-flight-plan': 'Marketing Campaign Plan', 'marketing-feed-report': 'Social Media Monthly Report',
  'marketing-mixdown': 'Marketing Channel Mix', 'marketing-bluemark': 'Brand Strategy', 'marketing-sticker-sheet': 'Social Media Portfolio', 'marketing-big-swirl': 'Marketing Strategy',
  // Business & Strategy
  'strategy-vision-2030': 'Vision 2030 Strategy', 'strategy-annual-review': 'Annual Report and Review', 'strategy-operating-model': 'Operating Model', 'strategy-merger-plan': 'Merger Integration Plan',
  'strategy-executive-brief': 'Executive Brief', 'strategy-strategy-map': 'Strategy Map', 'strategy-boardroom': 'Board Meeting', 'strategy-boardroom-noir': 'Board of Directors Presentation', 'strategy-market-entry': 'Market Entry Strategy',
  'strategy-playbook': 'Strategy Playbook', 'strategy-okr-cycle': 'OKR', 'strategy-risk-register': 'Risk Register', 'strategy-town-hall': 'Town Hall', 'strategy-case-method': 'Business Case Study',
  'strategy-ledger': 'Financial Strategy', 'strategy-keystone': 'Business Strategy Plan', 'strategy-board-paper': 'Board Paper', 'strategy-operating-memo': 'Operating Memo',
  'strategy-swiss-grid': 'Quarterly Business Review', 'strategy-bullseye': 'Annual Strategy and OKR', 'strategy-pre-read': 'Board Pre-Read', 'strategy-transit-map': 'Transformation Roadmap',
  'strategy-ash-case': 'Startup Business Case', 'strategy-violet-star': 'Board Business Case', 'strategy-fieldwork': 'Research Proposal', 'strategy-horizon-plan': 'Strategic Plan',
  'strategy-command-center': 'Operations Review', 'strategy-graphite-council': 'Operating Review', 'strategy-walnut-study': 'Board Proposal',
  // Product & Roadmap
  'product-product-launch': 'Product Launch', 'product-roadmap-studio': 'Product Roadmap', 'product-feature-spec': 'Feature Specification', 'product-sprint-review': 'Sprint Review',
  'product-product-vision': 'Product Vision', 'product-release-notes': 'Release Notes', 'product-ux-research': 'UX Research', 'product-design-sprint': 'Design Sprint',
  'product-beta-program': 'Beta Program', 'product-prd-deck': 'Product Requirements Document', 'product-go-to-market': 'Go-to-Market Strategy', 'product-changelog': 'Changelog',
  'product-ship-log': 'Software Release Update', 'product-launch-keynote': 'Product Launch Keynote', 'product-now-next-later': 'Now Next Later Roadmap', 'product-feature-tour': 'Product Demo',
  'product-cohort-review': 'Product Metrics Review', 'product-red-label': 'Brand Positioning', 'product-aubergine': 'Product Brand Strategy', 'product-harbour-gold': 'Brand Platform',
  // Technology & Architecture
  'tech-system-design': 'System Design', 'tech-cloud-native': 'Cloud Architecture', 'tech-api-reference': 'API Documentation', 'tech-data-platform': 'Data Platform Architecture',
  'tech-security-review': 'Security Review', 'tech-devops-pipeline': 'DevOps CI/CD Pipeline', 'tech-ai-strategy': 'AI Strategy', 'tech-microservices': 'Microservices Architecture',
  'tech-incident-review': 'Incident Review', 'tech-tech-radar': 'Technology Radar', 'tech-migration-plan': 'Cloud Migration Plan', 'tech-engineering-all-hands': 'Engineering All-Hands',
  // Reports & Analytics
  'reports-quarterly-results': 'Quarterly Results', 'reports-kpi-dashboard': 'KPI Dashboard', 'reports-financial-review': 'Financial Report', 'reports-research-report': 'Research Report',
  'reports-market-analysis': 'Market Analysis', 'reports-monthly-metrics': 'Monthly Business Review', 'reports-audit-summary': 'Audit Report', 'reports-survey-findings': 'Survey Results',
  'reports-performance-review': 'Performance Review', 'reports-forecast': 'Business Forecast', 'reports-budget-plan': 'Budget Presentation', 'reports-insights-digest': 'Insights Report',
  // Education & Training
  'education-classroom': 'Classroom Lesson', 'education-notebook': 'Notebook Lesson', 'education-chalkboard': 'Chalkboard Lesson', 'education-science-lab': 'Science Lab Report',
  'education-storybook': 'Storybook for Kids', 'education-lecture-notes': 'Lecture Notes', 'education-study-guide': 'Study Guide', 'education-workshop': 'Workshop', 'education-bootcamp': 'Bootcamp Training',
  'education-thesis-defense': 'Thesis Defense', 'education-webinar': 'Webinar', 'education-academy': 'Corporate Training', 'education-recitation': 'STEM Lecture', 'education-studio-practicum': 'Skills Training',
  'education-safety-briefing': 'Safety Training', 'education-lesson-plan': 'Lesson Plan', 'education-night-class': 'Evening Class Workshop', 'education-lecture-hall': 'Course Module', 'education-problem-set': 'Problem Set',
  'education-study-card': 'Study Cards', 'education-seminar': 'Seminar', 'education-syllabus': 'Course Syllabus', 'education-exit-ticket': 'Lesson with Exit Ticket', 'education-journal': 'Journal-Style Thesis Defense',
  'education-skill-tree': 'Training Program', 'education-capstone': 'Capstone Project', 'education-group-project': 'Group Project', 'education-viva': 'Viva Presentation',
  // Case Studies & Consulting
  'case-studies-client-story': 'Client Case Study', 'case-studies-success-story': 'Customer Success Story', 'case-studies-impact-report': 'Impact Report', 'case-studies-consulting-brief': 'Consulting Presentation',
  'case-studies-problem-solved': 'Case Study', 'case-studies-before-and-after': 'Before and After Case Study', 'case-studies-engagement-summary': 'Client Engagement Summary', 'case-studies-research-case': 'Research Case Study',
  'case-studies-customer-win': 'Customer Win Story', 'case-studies-portfolio': 'Project Portfolio', 'case-studies-transformation': 'Transformation Case Study', 'case-studies-findings-deck': 'Findings and Recommendations',
  // Team & HR
  'team-welcome-aboard': 'Employee Onboarding', 'team-all-hands': 'All-Hands Meeting', 'team-culture-deck': 'Company Culture', 'team-team-intro': 'Team Introduction',
  'team-performance-cycle': 'Performance Review Process', 'team-hiring-plan': 'Hiring Plan', 'team-benefits-guide': 'Employee Benefits', 'team-offsite': 'Team Offsite',
  'team-recognition': 'Employee Recognition', 'team-policy-update': 'HR Policy Update', 'team-org-update': 'Organization Update', 'team-values': 'Company Values',
  // two more in six categories (rounds 17 and 18)
  'pitch-floor-plan': 'Real Estate Pitch Deck', 'pitch-agent-run': 'AI Startup Pitch Deck', 'sales-race-day': 'Sponsorship Proposal', 'sales-sun-path': 'Solar Proposal',
  'marketing-made-to-measure': 'Buyer Persona', 'marketing-lightbeam': 'AI Search Visibility Report', 'strategy-four-corners': 'SWOT Analysis', 'strategy-container-yard': 'Supply Chain Strategy',
  'product-journey-line': 'Customer Journey Map', 'product-pocket-app': 'Mobile App Presentation', 'tech-strong-password': 'Cyber Security Awareness', 'tech-agent-loop': 'AI Agents',
  // Classic Corporate (round 16)
  'classic-board-paper': 'Board Report', 'classic-management-report': 'Corporate Presentation', 'classic-audit-committee': 'Internal Audit Report', 'classic-project-status': 'Project Status Report', 'classic-official-briefing': 'Government Presentation',
}

/**
 * "PPT" in the title (2026-12-21): about 30% of the template searches people type contain "ppt" and 23% "powerpoint" (docs/seo/TEMPLATE_KEYWORD_PLAN_2026-12-21.md; autocomplete),
 * and in India "ppt" is the word. "PPT template" claims nothing the page cannot do: the template is for presentations, opened and edited in the browser.
 * A phrase that already ends in "Presentation" loses it first ("Business Plan Presentation" → "Business Plan PPT Template", not "...Presentation PPT Template").
 */
export const pptTopic = (phrase: string): string => phrase.replace(/\s+Presentation$/i, '')

/** the phrase for a "… PPT Template" title, or null when "PPT" would cost more than it earns: "Technical Presentation" is searched as that, and "Technical PPT" is not */
const pptForm = (phrase: string): string | null => {
  const p = pptTopic(phrase)
  return p.includes(' ') ? p : null
}

/** the phrase of a category, for a template that has only a style name ("Orbit" → "Orbit pitch deck template") */
const CATEGORY_PHRASE: Record<string, string> = {
  pitch: 'Pitch Deck', sales: 'Sales Presentation', marketing: 'Marketing Presentation', strategy: 'Business Strategy', product: 'Product Presentation',
  tech: 'Technology Presentation', reports: 'Report Presentation', education: 'Education Presentation', 'case-studies': 'Case Study Presentation', team: 'Team Presentation', classic: 'Corporate Presentation',
}

/** the noun that completes the phrase: "Pitch Deck" + "template", but "Annual Review" + "presentation template" */
const noun = (phrase: string) => (/\b(deck|presentation|report|proposal|update|plan|brief|memo|review|results|study|story|documentation|kit|guidelines|calendar|notes|log|roadmap|summary|analysis|forecast|keynote|strategy)$/i.test(phrase) ? 'Template' : 'Presentation Template')

export interface TemplateLike { id: string; name: string; premium: boolean; tagline: string; category: string; /** downloads as a .pptx with no account (round 11) */ freeDownload?: boolean }

/** the topic of the page, when the template is named for one */
export const topicOf = (d: Pick<TemplateLike, 'id'>): string | undefined => SEARCH_PHRASE[d.id]

/** the page title without the site's suffix (the site adds " | SlidesDone"); 47 characters at most, so the whole title stays within 60 */
export function templateTitle(d: TemplateLike, categoryName: string): string {
  const t = topicOf(d)
  const free = d.premium ? '' : 'Free '
  if (t) {
    const n = noun(t), p = pptForm(t)
    // a free .pptx download says so in the title ("Free" still leads, suite 145 #19): "X template free download" is how these are searched (KEYWORDS.md, autocomplete 2026-12-17)
    if (d.freeDownload) return firstFit([...(p ? [`Free ${p} PPT Template Download`, `Free ${p} PPT Template`] : []), `Free ${t} ${n} Download`, `Free ${t} Template Download`, `${free}${t} ${n}`, `${free}${t} Template`, `${t} Template`], 47)
    return firstFit([...(p ? [`${free}${p} PPT Template`] : []), `${free}${t} ${n}`, `${free}${t} Template`, `${t} Template`], 47)
  }
  const head = CATEGORY_PHRASE[d.category] ?? `${categoryName} Presentation`
  return firstFit([`${free}${d.name}: ${head} PPT Template`, `${free}${d.name}: ${head} Template`, `${free}${d.name} ${head} Template`, `${free}${d.name} Template`, `${d.name} Template`], 47)
}

/** the page's H1 */
export const templateHeading = (d: TemplateLike): string => {
  const t = topicOf(d)
  const free = d.premium ? '' : 'Free '
  return t ? `${free}${t} ${noun(t)}` : `${free}${d.name} Template`
}

/** slide kinds → how a reader would say it, most telling first (a roadmap says more about a deck than a title slide) */
const KIND_WORDS: [string, string][] = [
  ['matrix', 'a 2×2 matrix'], ['roadmap', 'a roadmap'], ['funnel', 'a funnel'], ['architecture', 'an architecture diagram'], ['swot', 'a SWOT page'], ['case-study', 'a case study'],
  ['pricing', 'a pricing page'], ['timeline', 'a timeline'], ['table', 'a table'], ['chart', 'charts'], ['comparison', 'a comparison'], ['metrics', 'key numbers'], ['process', 'a process flow'],
  ['team', 'a team page'], ['pillars', 'key pillars'], ['agenda', 'an agenda'],
]
/** up to three kinds of slide the deck really holds, for the description ("a roadmap, a timeline and charts") */
export function slideKinds(layouts: readonly string[]): string {
  const have = new Set(layouts)
  const words = KIND_WORDS.filter(([k]) => have.has(k)).map(([, w]) => w).slice(0, 3)
  return words.length <= 1 ? (words[0] ?? 'ready-made slides') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

/** the meta description: whole sentences, at most 158 characters; for a topic template it leads with the topic and says what the deck holds */
export function templateDescription(d: TemplateLike, layouts: readonly string[]): string | null {
  const t = topicOf(d)
  if (!t) return null // a style-named template keeps the tagline-led description of the page
  const n = layouts.length
  const kinds = slideKinds(layouts)
  const p = pptForm(t)
  const lead = `${d.premium ? '' : 'Free '}${p ? `${p} PPT template` : `${t} ${noun(t).toLowerCase()}`}`
  if (d.freeDownload) return firstFit([
    `${lead} to download as a PowerPoint file, without sign-up or login: ${n} slides with ${kinds}. Or edit it in your browser with AI.`,
    `${lead} to download as a PowerPoint file, without sign-up or login: ${n} slides with ${kinds}.`,
    `${lead} to download as a PowerPoint file, without sign-up or login: ${n} slides.`,
    `${lead} to download, without sign-up or login: ${n} slides.`,
  ], 158)
  return firstFit([
    `${lead}: ${n} slides with ${kinds}. Edit it in your browser, and let AI fill it in for your topic.`,
    `${lead}: ${n} slides with ${kinds}. Edit it in your browser with AI.`,
    `${lead}: ${n} slides with ${kinds}. Edit it in your browser.`,
    `${lead} with ${n} slides. Edit it in your browser.`,
  ], 158)
}
