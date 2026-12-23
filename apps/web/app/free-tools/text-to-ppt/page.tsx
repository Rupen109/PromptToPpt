import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { ScriptTool } from '@/components/free-tools/ScriptTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  // "text to PPT" is how most people search for this (docs/seo/keyword-status-2026-12-17/KEYWORDS.md §3); the old address /free-tools/script-to-slides moves here for good (308)
  title: 'Text to PPT Converter: Free AI Script to Slides',
  description: 'Text to PPT with AI: paste the script of your Reel, video, talk or podcast and get a slide-by-slide outline, then an editable presentation. Free.',
  alternates: { canonical: '/free-tools/text-to-ppt' },
})

export default function Page() {
  return (
    <ToolShell
      path="/free-tools/text-to-ppt"
      title="Text to PPT: Turn a Video or Reel Script into Slides"
      intro="Paste the script or caption of your Reel, YouTube video, talk or podcast: any text you will speak. AI turns each beat into a slide you can edit, present or share."
      steps={[
        { title: 'Paste your script', text: 'A Reel caption, a YouTube script, a speech or a podcast outline. Up to 6,000 characters.' },
        { title: 'Get the outline', text: 'One slide per beat, in your order, with the hook first and your call to action last. Your facts and numbers stay as you wrote them.' },
        { title: 'Open it in the editor', text: 'Turn the outline into a designed, editable presentation built from your own script.' },
      ]}
      faqs={[
        { q: 'Is this a video downloader?', a: 'No. It works from the script you paste. We do not download videos from Instagram, YouTube or any other site.' },
        { q: 'Will it change what I wrote?', a: 'It reorganises your script into slides and keeps your facts, names and numbers. It is told not to add facts you did not write.' },
        { q: 'How many slides do I get?', a: 'About one slide per minute of speaking, between 5 and 12, depending on the length of your script.' },
        { q: 'Is there a free text to PPT AI tool?', a: 'Yes. Paste a script here and get a slide-by-slide outline with no sign-up. For notes, an article or any other text, use the free Notes to PPT tool, or paste it into the box on the home page. Making the full designed deck uses the free plan’s credits.' },
        { q: 'Can I use text to PPT AI free of charge?', a: 'Yes. The outline step is text to PPT AI free: paste your text, get a slide-by-slide outline, and decide whether to make the designed deck. Making the full deck uses the free plan’s monthly credits after a free sign-up.' },
        { q: 'Can AI turn any text into a PPT?', a: 'Yes. Whether it is a script, class notes or an article, paste it, check the outline, and the AI writes and designs each slide from your words, keeping your facts, names and numbers.' },
        { q: 'Is it free?', a: 'Yes, no sign-up is needed for the outline. There is a daily limit per visitor. Making the full designed deck uses the free plan credits.' },
        { q: 'What happens to my script?', a: 'It is read by AI for this request and removed within an hour if you do not continue. We do not train models on it.' },
      ]}
      related={[{ href: '/free-tools/video-to-ppt', label: 'Video to PPT' }, { href: '/free-tools/youtube-to-ppt', label: 'YouTube to PPT' }, { href: '/free-tools/pdf-to-presentation', label: 'PDF to PPT with AI' }, { href: '/ai-ppt-maker', label: 'Free AI PPT maker' }]}
    >
      <ScriptTool />
    </ToolShell>
  )
}
