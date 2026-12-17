/** The header's menu contents, plain data: the desktop menus (NavMenus.tsx) and the phone/tablet menu (MobileNav.tsx) list the same things. */

/**
 * Features: what SlidesDone does, in three groups, each linking to its own page (or the home page section that shows it). Only features that exist and can be used
 * today are listed (landing rules: nothing promised that is not built).
 */
export const FEATURE_GROUPS: { title: string; items: { href: string; label: string; text: string }[] }[] = [
  {
    title: 'Create with AI',
    items: [
      { href: '/ai-ppt-maker', label: 'Free AI PPT maker', text: 'Describe a topic and get an editable PowerPoint deck' },
      { href: '/ai-pitch-deck-generator', label: 'Pitch deck generator', text: 'An investor deck in the order investors expect' },
      { href: '/free-tools/pdf-to-presentation', label: 'PDF to PPT with AI', text: 'Turn a PDF into a designed, editable deck' },
      { href: '/free-tools/word-to-ppt', label: 'Word to PPT', text: 'See the slides a Word document makes, then build the deck' },
      { href: '/free-tools/excel-to-ppt', label: 'Excel to PPT', text: 'Charts and slides from a spreadsheet or CSV' },
      { href: '/free-tools/chatgpt-to-ppt', label: 'ChatGPT to PPT', text: 'Paste an AI chat answer and get a clean deck' },
      { href: '/free-tools/url-to-ppt', label: 'URL to PPT', text: 'A deck from a web page or Wikipedia article' },
      { href: '/free-tools/video-to-ppt', label: 'Video to PPT', text: 'Make slides from a recording you upload' },
      { href: '/free-tools/youtube-to-ppt', label: 'YouTube to PPT', text: 'Paste a YouTube link and get a deck from the video' },
      { href: '/free-tools/text-to-ppt', label: 'Text to PPT', text: 'Turn a script or any text into slides' },
    ],
  },
  {
    title: 'PDF and file tools',
    items: [
      { href: '/free-tools/pdf-to-ppt', label: 'PDF to PPT', text: 'A PowerPoint file with editable text, page by page' },
      { href: '/free-tools/pdf-editor', label: 'PDF editor', text: 'Edit text and pictures in a PDF' },
      { href: '/free-tools/merge-pdf', label: 'Merge and split PDF', text: 'Combine PDFs or take pages out of one' },
      { href: '/free-tools/compress-pdf', label: 'Compress PDF', text: 'Make a PDF smaller, in your browser' },
      { href: '/free-tools/pdf-to-jpg', label: 'PDF to JPG', text: 'Save each page as a picture' },
      { href: '/free-tools/presentation-outline-generator', label: 'Outline generator', text: 'A slide-by-slide outline for any topic' },
      { href: '/free-tools/presentation-topic-generator', label: 'Topic generator', text: '20 presentation topic ideas for any subject' },
      { href: '/free-tools/speaker-notes-generator', label: 'Speaker notes generator', text: 'What to say on each slide, timed' },
      { href: '/free-tools/ppt-summarizer', label: 'PPT summarizer', text: 'Key points and a summary of any deck' },
    ],
  },
  {
    title: 'Edit and present',
    items: [
      { href: '/#studio', label: 'AI presentation editor', text: 'Change slides by asking in plain words' },
      { href: '/morph-animation-templates', label: 'Morph animation templates', text: 'Slides that flow smoothly into the next' },
      { href: '/templates', label: 'Presentation templates', text: 'Designs for every kind of deck' },
      { href: '/pricing', label: 'Export to PowerPoint and PDF', text: 'Download as PPTX, PDF, images or HTML' },
    ],
  },
]

/** Resources: the blog, trending, the how-to guides and the free tools */
export const RESOURCE_LINKS: { href: string; label: string; text: string }[] = [
  { href: '/free-tools', label: 'Free tools', text: 'PDF tools and presentation helpers, no sign-up' },
  { href: '/blog', label: 'Blog', text: 'Articles on better presentations' },
  { href: '/trending', label: 'Trending', text: 'What’s trending, in a short read' },
  { href: '/guides', label: 'Guides', text: 'How to use SlidesDone, step by step' },
]
