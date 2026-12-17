import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { OutlineTool } from '@/components/free-tools/OutlineTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'Topic to PPT Outline Generator: Free with AI',
  description: 'Type your topic and get a clear slide-by-slide presentation outline in seconds. Free, no sign-up. Turn it into a finished deck with one click.',
  alternates: { canonical: '/free-tools/presentation-outline-generator' },
})

export default function Page() {
  return (
    <ToolShell
      path="/free-tools/presentation-outline-generator"
      title="Free AI Presentation Outline Generator"
      intro="Tell us your topic and who it is for. Get a slide-by-slide outline with a story that flows from the opening to the close, then turn it into a designed presentation."
      steps={[
        { title: 'Describe your topic', text: 'A few words are enough. Add your audience and the number of slides if you know them.' },
        { title: 'Get your outline', text: 'Every slide has a clear title and three supporting points, in an order that tells one story.' },
        { title: 'Make it a deck', text: 'One click opens the editor with your outline already filled in, ready to be designed.' },
      ]}
      guide={[
        { title: 'What you get', paragraphs: ['A title for the talk and an outline of 5 to 12 slides (8 by default). The first slide is the opening and the last is the close or the next step.'], points: ['Each slide has a title that states its point, in at most nine words.', 'Each slide has three short points, so nothing is a wall of text.', 'The slides follow one story from first to last, one idea per slide.'] },
        { title: 'Choose the kind of outline', paragraphs: ['The kind tells the outline which story to tell. Pick the closest one.'], table: { head: ['Kind', 'Use it for'], rows: [['General', 'Any topic that does not fit the others'], ['Business', 'Updates, plans and reviews for colleagues and managers'], ['Sales', 'Showing a product or service to a customer'], ['Marketing', 'Campaigns, plans and results'], ['Pitch', 'Introducing an idea or a company to investors'], ['Education', 'Lessons, lectures and training'], ['Research', 'Findings, methods and conclusions'], ['Proposal', 'Asking a client or a committee to approve something']] } },
        { title: 'How to get a better outline', points: ['Say who it is for. The audience is its own field: it changes the vocabulary and the examples.', 'Write the topic as a sentence, not a word: "why small shops should accept UPI" gives a sharper story than "payments". You have up to 300 characters.', 'Choose the slide count by time: about one slide a minute is a good rule.', 'Pick the language in the site header: the outline is written in it.', 'The outline is a starting structure. Replace general points with your own facts before you present.'] },
        { title: 'When to use a different tool', paragraphs: ['If you already have a document, start from it instead: the free PDF to Presentation tool builds an outline from your own PDF, and the editor can build a deck from files, links and recordings. The outline generator is for when you are starting from an idea.'] },
      ]}
      checkedOn="10 December 2026"
      faqs={[
        { q: 'Is the outline generator really free?', a: 'Yes. You can generate outlines without signing up. There is a daily limit per visitor so the tool stays free for everyone.' },
        { q: 'How many slides should my presentation have?', a: 'A good rule is about one slide per minute you will speak. For a 10-minute talk choose 8 to 10 slides; for a short pitch choose 5 to 7.' },
        { q: 'Can I edit the outline?', a: 'Copy it anywhere, or open it in the editor where every title and bullet can be changed before and after the slides are designed.' },
        { q: 'Does it make up numbers?', a: 'No. The outline is built from your topic and avoids inventing statistics, quotes or customer names.' },
        { q: 'Can I choose the number of slides?', a: 'Yes, from 5 to 12. The default is 8.' },
        { q: 'Which languages does it write in?', a: 'The language you pick in the site header. If you pick none, it follows the language of your topic.' },
        { q: 'Can I use my own document instead of a topic?', a: 'Yes. Use the free PDF to Presentation tool for a PDF, or the editor to build a deck from files, links and recordings.' },
      ]}
      related={[{ href: '/free-tools/pdf-to-presentation', label: 'Free PDF to presentation' }, { href: '/templates', label: 'Free presentation templates' }]}
    >
      <OutlineTool />
    </ToolShell>
  )
}
