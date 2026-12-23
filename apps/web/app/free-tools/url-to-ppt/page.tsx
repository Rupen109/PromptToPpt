import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { exportLine, loadPlanFacts } from '@/lib/plan-facts'
import { ToolShell } from '@/components/free-tools/ToolShell'
import { UrlTool } from '@/components/free-tools/UrlTool'

export const metadata: Metadata = withShare({
  title: 'URL to PPT: Free Web Page and Wikipedia to PPT',
  description: 'Link to PPT converter, free: paste a web page or Wikipedia URL and see the slide outline its headings make, with no sign-up. Then build an editable deck.',
  alternates: { canonical: '/free-tools/url-to-ppt' },
})

/**
 * URL / Wikipedia to PPT (2026-12-17). Pages are read with the editor's SSRF-safe link reader (sources/extract.ts fetchPage via safeFetch); Wikipedia links through
 * Wikipedia's own API (research/wikipedia.ts readWikipediaLink). The outline is made by code from the page's headings (free-tools/outline-from.ts). No AI.
 */
export default async function Page() {
  const f = await loadPlanFacts() // what the free plan downloads, from the live plan data (lib/plan-facts.ts)
  return (
    <ToolShell
      path="/free-tools/url-to-ppt"
      title="URL to PPT: Turn a Web Page into Slides"
      intro="URL to PPT, free: paste a link to an article, a blog post or a Wikipedia page and see the slide outline its own headings make, right here with no sign-up. Then turn it into a designed presentation you can edit."
      highlights={['No sign-up for the outline', 'Wikipedia read cleanly', 'No AI on the preview', 'Deleted after 1 hour']}
      stepsTitle="How to convert a URL to PPT in 3 steps"
      steps={[
        { title: 'Paste the link', text: 'Any public web page or Wikipedia article. A link without https:// works too.' },
        { title: 'Check the outline', text: 'The page’s introduction opens the deck, each main heading becomes a slide, and its list or first sentences become the points.' },
        { title: 'Make slides', text: 'Open the outline in the editor: AI writes and designs each slide from the whole page, and can name the page as the source.' },
      ]}
      guide={[
        {
          title: 'How do I turn a website into a PowerPoint?',
          paragraphs: [
            'Paste the address above. The page is fetched by our server with the same safe reader the editor uses for link sources: it only visits public addresses, re-checks every redirect, and stops at 2 MB and 10 seconds. It keeps the article and leaves out the menu, header, footer, side bars, forms and adverts, then reads the article’s own headings (H2 to H4) and the paragraphs and lists under each.',
            'From that, the outline is made by code: the introduction becomes an opening slide, each main heading becomes a slide, and the page’s list items (or the first sentence of each paragraph) become its points, up to five per slide and 14 slides. Tables on the page are kept as tables for the editor, so their figures can become charts.',
            'Press Make slides to open the editor with the outline and the whole page attached as a source. AI writes each slide from the page’s text, keeping its facts and numbers, and can cite the page on the last slide.',
          ],
        },
        {
          title: 'How do I convert a Wikipedia article to a PPT?',
          paragraphs: [
            'Paste the article’s link, from any language edition (en.wikipedia.org, hi.wikipedia.org and so on), desktop or mobile. Wikipedia links are not scraped: the article is read through Wikipedia’s own public API as clean text with its section headings, so footnote marks, infoboxes and edit links never reach your slides.',
            'The lead section opens the deck as “About …”, and the article’s sections become slides in their order, with sub-sections as points. References, Notes, See also, External links and Further reading are left out, because they are lists of sources rather than content to present. Wikipedia text is free to reuse under its licence (CC BY-SA), which asks you to credit it: keep the source line the editor adds.',
          ],
        },
        {
          title: 'Worked example: a guide page with three headings',
          paragraphs: ['A rainwater-harvesting guide with an introduction, three H2 headings (Why harvest rain, What you need, Costs), a three-item list, and a References heading gives this outline:'],
          table: {
            head: ['On the page', 'In the outline'],
            rows: [
              ['The introduction paragraph', 'Slide 1 “About Rainwater harvesting guide”, with its first sentence as a point'],
              ['H2 “Why harvest rain” and a paragraph', 'Slide 2 with “Groundwater in the city fell by 4 metres in ten years.”'],
              ['H2 “What you need” and a three-item list', 'Slide 3 with the three list items as points'],
              ['H2 “Costs”', 'Slide 4 “Costs”'],
              ['H2 “References” and the links under it', 'Left out'],
              ['Menu, footer and “© Site”', 'Left out'],
            ],
          },
        },
        {
          title: 'Is URL to PPT free?',
          paragraphs: [`Yes. The outline is free with no account, within a fair hourly limit per visitor. Making the designed deck needs a free sign-up and uses the free plan’s monthly credits; on the free plan you make and edit it in your browser. ${exportLine(f)}`],
        },
        {
          title: 'Who uses it',
          points: [
            'Students presenting a topic from Wikipedia or a news article.',
            'Marketers turning a blog post into a webinar or a social carousel deck.',
            'Teachers making a lesson deck from a reference page.',
            'Teams summarising a product page, a policy page or a report published online.',
          ],
        },
        {
          title: 'Tips for the best result',
          points: [
            'Use the article’s own address, not a search results page or a home page full of links.',
            'Pages with clear headings give the best outline; a page with none is split by paragraph, and the page says so.',
            'If a site refuses automated reading (many news sites do), copy the article’s text into ChatGPT to PPT or Text to PPT instead.',
            'Check figures and dates against the page before presenting: the deck keeps them exactly as the page states them.',
          ],
        },
        {
          title: 'Limits, said plainly',
          points: [
            'Public pages only: pages behind a login or a paywall, and private network addresses, are not read.',
            'Pages that build their text with JavaScript after loading may show little or nothing.',
            'Up to 2 MB of page, read within 10 seconds; YouTube links belong in YouTube to PPT.',
            'The page’s text is kept for one hour for the editor, then removed. It is never used to train AI models.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'Is there a free link to PPT converter?', a: 'Yes. This is one: paste the link of a public web page or a Wikipedia article, see the outline its headings make with no sign-up, and press Make slides for a designed, editable deck.' },
        { q: 'How do I convert a URL into a PowerPoint presentation?', a: 'Paste the link on this page, press Get the outline, check the slides made from the page’s headings, then press Make slides to get a designed deck.' },
        { q: 'Can I make a PPT from a Wikipedia article?', a: 'Yes. Paste the article’s link in any language. It is read through Wikipedia’s own API, sections become slides, and references are left out.' },
        { q: 'Is Wikipedia reliable enough for a presentation?', a: 'It is a good starting point for an overview, and its articles link their sources. For school or work, check key facts and figures against the sources the article cites, and credit Wikipedia on the last slide.' },
        { q: 'Why can a page not be read?', a: 'The site may block automated reading, need a login, sit behind a paywall, or build its text with JavaScript. Copy the text and paste it into ChatGPT to PPT or Text to PPT instead.' },
        { q: 'Is it free?', a: 'Yes. The outline is free with no sign-up. Making the designed deck uses the free plan’s credits after a free sign-up.' },
        { q: 'Does the deck say where the content came from?', a: 'The page is attached to the deck as a source, and the editor is asked to name it on the last slide. You can edit or remove that line.' },
      ]}
      related={[
        { href: '/free-tools/youtube-to-ppt', label: 'YouTube to PPT' },
        { href: '/free-tools/chatgpt-to-ppt', label: 'ChatGPT to PPT' },
        { href: '/free-tools/word-to-ppt', label: 'Word to PPT' },
        { href: '/free-tools/pdf-to-presentation', label: 'PDF to PPT with AI' },
        { href: '/free-templates/education-presentation-templates', label: 'Free education templates' },
      ]}
    >
      <UrlTool />
    </ToolShell>
  )
}
