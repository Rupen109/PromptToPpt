import { PPT_MAX_PAGES } from './pdf-limits'
import type { CardTone } from '@/components/ui/Card'

/**
 * THE list of free tools (and the templates card that leads the tools page): the tools page, the sitemap and llms.txt all read it, so a new tool is listed
 * everywhere at once. `href` is the tool's page; `text` is its one-line job (also what answer engines get).
 */
export interface Tool { href: string; badge: string; name: string; text: string; points: string[]; tone: CardTone }

/** Templates always come first. Three cards fill the first row; the fourth sits centred under them. Same card design for all four. */
export const TOOL_CARDS: Tool[] = [
  { href: '/templates', badge: 'Templates', name: 'Free Presentation Templates', text: 'Designed templates. Edit online, let AI fill them in.', points: ['Pitch, sales, marketing, strategy…', 'Edit and present from your browser', 'First 3 designs per collection free'], tone: 'mist' },
  { href: '/free-tools/pdf-editor', badge: 'New · In your browser', name: 'Free PDF Editor', text: 'Edit a PDF online. Nothing is uploaded.', points: ['Change text, add text, whiteout, highlight', 'Sign, draw, add shapes and pictures', 'Rotate, reorder and delete pages'], tone: 'yellow' },
  { href: '/free-tools/presentation-outline-generator', badge: 'AI · Free', name: 'Free AI Presentation Outline Generator', text: 'Your topic in, a clear slide-by-slide outline out.', points: ['Pick the type, audience and length', 'A story that flows from open to close', 'One click turns it into a full deck'], tone: 'cream' },
  { href: '/free-tools/pdf-to-presentation', badge: 'AI · Free', name: 'Free PDF to Presentation', text: 'Turn a report or paper into a summary and slides.', points: ['Summary, key points and slide outline', 'Executive, academic, business and more', 'Continue as an editable designed deck'], tone: 'lavender' },
  { href: '/free-tools/pdf-to-ppt', badge: 'In your browser', name: 'Free PDF to PPT Converter', text: 'Convert a PDF to a PowerPoint file. Nothing is uploaded.', points: ['Same look, editable text; free OCR for scans', `Up to ${PPT_MAX_PAGES} pages, no sign-up`, 'Download the .pptx instantly'], tone: 'peach' },
  { href: '/free-tools/merge-pdf', badge: 'New · In your browser', name: 'Free Merge PDF', text: 'Combine PDF files into one. Nothing is uploaded.', points: ['Any order: drag or use the arrows', 'Text, links and fonts kept', 'Up to 30 PDFs at once'], tone: 'mist' },
  { href: '/free-tools/split-pdf', badge: 'New · In your browser', name: 'Free Split PDF', text: 'Split a PDF or extract pages. Nothing is uploaded.', points: ['Every page, ranges, or chosen pages', 'Several files download as one zip', 'Text, links and fonts kept'], tone: 'lavender' },
  { href: '/free-tools/organize-pdf', badge: 'New · In your browser', name: 'Free Organize PDF Pages', text: 'Reorder, rotate and delete PDF pages. Nothing is uploaded.', points: ['See a picture of every page', 'Drag to reorder, rotate losslessly', 'Delete the pages you do not need'], tone: 'cream' },
  { href: '/free-tools/compress-pdf', badge: 'New · In your browser', name: 'Free Compress PDF', text: 'Make a PDF smaller for email and upload. Nothing is uploaded.', points: ['Light, recommended or strong', 'Text stays sharp, photos shrink', 'See the saving before you download'], tone: 'peach' },
  { href: '/free-tools/pdf-to-jpg', badge: 'In your browser', name: 'Free PDF to JPG Converter', text: 'Turn PDF pages into pictures. Nothing is uploaded.', points: ['Standard, high or maximum quality', 'All pages, or only the ones you pick', 'Download one by one or as a zip'], tone: 'white' },
  { href: '/free-tools/sitemap-generator', badge: 'Free', name: 'Free Sitemap Generator', text: 'Get a sitemap.xml for your website in one click.', points: ['Visits your pages like a search bot', 'Follows robots.txt and noindex', 'Download, copy or submit to Google'], tone: 'white' },
  { href: '/free-tools/youtube-to-ppt', badge: 'AI · Free', name: 'Free YouTube to PPT Converter', text: 'Paste a YouTube link and get the key points and a deck.', points: ['Public videos up to 30 minutes, no sign-up', 'Key points with the time each one starts', 'No link? Paste the transcript instead'], tone: 'white' },
  { href: '/free-tools/video-to-slides', badge: 'AI · Free', name: 'Free Audio & Video to Slides', text: 'Upload your own recording and get a transcript and a deck.', points: ['Lectures, meetings and voice notes', 'Written in the language that is spoken', 'Turn the transcript into a designed deck'], tone: 'white' },
  { href: '/free-tools/speaker-notes-generator', badge: 'AI · Free', name: 'Free AI Speaker Notes Generator', text: 'Paste your slides or upload a .pptx and get what to say on each one.', points: ['Timed notes for up to 30 slides', 'Short, normal or detailed; five tones', 'Copy, download or add them to your deck'], tone: 'cream' },
  { href: '/free-tools/presentation-topic-generator', badge: 'AI · Free', name: 'Free Presentation Topic Generator', text: 'A subject in, 20 fresh presentation topics out, each one click from a deck.', points: ['For a school class, a college stream or work', 'A one-line angle and a kind for each idea', 'Ideas about your own country, if you like'], tone: 'lavender' },
  { href: '/free-tools/ppt-summarizer', badge: 'AI · Free', name: 'Free PPT Summarizer', text: 'Upload a PowerPoint or PDF deck and get its key points and summary.', points: ['Key points and a one-paragraph summary', 'One line for every slide', 'Turn it into a shorter deck'], tone: 'mist' },
  { href: '/free-tools/script-to-slides', badge: 'AI · Free', name: 'Free Video & Reel Script to Slides', text: 'Paste a script and get a slide-by-slide outline.', points: ['Reels, YouTube videos, talks and podcasts', 'Follows your beats, keeps your facts', 'Open it as a designed, editable deck'], tone: 'white' },
]

/** the tools alone (not the templates card) */
export const FREE_TOOLS = TOOL_CARDS.filter((t) => t.href.startsWith('/free-tools/'))
