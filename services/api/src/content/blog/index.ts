import aiPresentationMakerForStudents from './ai-presentation-maker-for-students.ts'
import createPresentationWithAi from './create-presentation-with-ai.ts'
import designPrinciples from './design-principles.ts'
import downloadFromSlideshare from './how-to-download-ppt-from-slideshare.ts'
import chatgptForPowerpoint from './how-to-use-chatgpt-for-powerpoint-presentations.ts'
import eyeContact from './how-to-maintain-eye-contact-during-a-presentation.ts'
import presentationWithGemini from './how-to-make-a-presentation-with-gemini.ts'
import presentationSkills from './presentation-skills.ts'
import thankYouSlide from './thank-you-slide-for-presentation.ts'
import typesOfPresentations from './types-of-presentations.ts'
import executiveSummary from './what-is-an-executive-summary.ts'
import chooseSoftware from './how-to-choose-presentation-software.ts'
import magicslidesAlternatives from './magicslides-alternatives.ts'
import pdfToPresentation from './pdf-to-presentation.ts'
import promptToPpt from './prompt-to-ppt.ts'
import slidesdonePricing from './slidesdone-pricing.ts'
import slidesdoneVsBeautifulAi from './slidesdone-vs-beautiful-ai.ts'
import geminiNotebook from './gemini-notebook.ts'
import metaMuse from './meta-muse-ai-agent.ts'

/** One article that ships with the code, as a DRAFT for the owner to read and publish (seed-blog.ts). */
export interface BlogArticle {
  slug: string
  title: string
  summary: string
  seoTitle: string
  seoDescription: string
  tags: string[]
  /** a picture in apps/web/public/blog-media/<slug>/ (shipped with the website), written as /blog-media/<slug>/<name>.jpg */
  coverUrl: string
  coverAlt: string
  featured: boolean
  /** the order the calendar publishes them in (docs/BLOG_SEO_STRATEGY.md section 5) */
  sortOrder: number
  /** the Tuesday the calendar planned it for (information only: nothing is scheduled by it) */
  plannedFor: string
  /** the signature; omitted = "SlidesDone team" (the owner can change it per article in Owner → Content). All three first articles carry the owner's name (his word, 2026-12-10). */
  authorName?: string
  /** the day the prices printed in the article were read, as written in it ("16 December 2026"); without it an article may print no price (seed-blog.test.ts) */
  pricesCheckedOn?: string
  /** Markdown. No H1 (the title is the H1). */
  body: string
}

export const BLOG_ARTICLES: BlogArticle[] = [pdfToPresentation, promptToPpt, designPrinciples, createPresentationWithAi, aiPresentationMakerForStudents, magicslidesAlternatives, slidesdonePricing, slidesdoneVsBeautifulAi, downloadFromSlideshare, chatgptForPowerpoint, presentationWithGemini, presentationSkills, eyeContact, thankYouSlide, typesOfPresentations, executiveSummary, chooseSoftware, geminiNotebook, metaMuse]
