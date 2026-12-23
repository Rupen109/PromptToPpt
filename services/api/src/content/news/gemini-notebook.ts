import type { ShippedNews } from './index.ts'

/**
 * Facts read on Google's own pages on 24 December 2026: blog.google "NotebookLM is now Gemini Notebook" (16 July 2026), Google Workspace Updates (16 July, 21 October,
 * 18 November, 24 November and 18 December 2026 posts), the Gemini Notebook Help page "Generate Slide Decks in Gemini Notebook" and notebook.google.com. The longer
 * explainer is the blog article /blog/gemini-notebook. Left out: anything only third-party sites say (the "Gemini 4" upgrade), prices and plan limits.
 */
const item: ShippedNews = {
  slug: 'notebooklm-is-now-gemini-notebook',
  title: 'NotebookLM is now Gemini Notebook: what Google has added',
  summary: 'Google has renamed NotebookLM to Gemini Notebook and keeps adding to it. Its own pages list slide decks with a PPTX download, flashcards, sites made from notes, and, from 18 December 2026, Immersive Audio Overviews and comics.',
  keyPoints: [
    'Google announced the new name on its blog on 16 July 2026: Gemini Notebook is a standalone product that also appears in the Gemini app and in Search.',
    'Google Workspace Updates says the change rolls out over time, admins need to do nothing, and old NotebookLM links redirect.',
    'Its Slide Deck feature makes a deck from the sources in a notebook, with an optional outline review, and downloads it as PDF or PPTX.',
    'Since October, Google Workspace Updates has announced more control over Slide Decks, sites from notes, flashcards, and Immersive Audio Overviews and comics.',
  ],
  background: [
    'A source-grounded notebook works differently from an open chatbot. Instead of answering from everything the model learned in training, it answers from the files, links and notes you add, and it points to the passage it used. That makes answers easier to check, and it is why tools like this are popular for studying, research and reading long reports: the reader can always go back to the original.',
    'Turning sources into slides is a two-step job. The first step is selection: deciding which few points, numbers and examples matter for this audience. The second is design: one idea per slide, readable text, and charts for figures. AI tools help most with the first step when they quote their sources, and people still need to check every number and name before they present.',
    'A PPTX file is the PowerPoint format, and it is widely used for sharing presentations between tools. When a deck downloads as PPTX, its text boxes and slides can be opened and edited in presentation software, which matters for anyone who needs to change wording, add a logo or fix a detail after the first draft.',
  ],
  why: 'NotebookLM was one of the most used AI study and research tools, and its new name and slide decks bring it into the Gemini app many people already use.',
  terms: [
    { term: 'Audio Overview', meaning: 'A spoken summary that Gemini Notebook makes from the sources in a notebook, so you can listen to the key points instead of reading them.' },
    { term: 'Source-grounded', meaning: 'Answers that come from the documents you provide and point back to them, rather than from the model\'s general knowledge.' },
  ],
  tags: ['ai', 'google', 'gemini'],
  coverUrl: '/blog-media/gemini-notebook/news.jpg',
  coverAlt: 'NotebookLM is now Gemini Notebook, with the features Google has added since: slide decks, sites, flashcards, audio and comics',
  sourceName: 'Google',
  sourceUrl: 'https://blog.google/innovation-and-ai/products/gemini-notebook/notebooklm-gemini-notebook/',
}

export default item
