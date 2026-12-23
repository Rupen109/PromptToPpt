import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { ToolShell } from '@/components/free-tools/ToolShell'
import { YoutubeTool } from '@/components/free-tools/YoutubeTool'

export const metadata: Metadata = withShare({
  // "YouTube to PPT" is how people search for it (KEYWORDS.md §3); the old address /free-tools/youtube-transcript-to-slides moves here for good (308)
  title: 'YouTube to PPT Converter: Free Video to Slides',
  description: 'YouTube to PPT, free: paste a public video link, get its key points with times and turn them into an editable presentation. Up to 30 minutes, no sign-up.',
  alternates: { canonical: '/free-tools/youtube-to-ppt' },
})

export default function Page() {
  return (
    <ToolShell
      path="/free-tools/youtube-to-ppt"
      title="YouTube to PPT: Turn a Video into Slides"
      intro="Paste a link to a public YouTube video and get its key points, each with the time it starts. Then turn them into a designed presentation in one click. No link, or a private video? Paste the transcript instead."
      steps={[
        { title: 'Paste the link', text: 'Copy the address of a public YouTube video (a youtube.com or youtu.be link, Shorts too) and paste it here. Without an account it works for videos up to 30 minutes.' },
        { title: 'Get the key points', text: 'Google’s Gemini watches the video through its public link and writes 6 to 12 key points, each with a short heading, a summary and the time it starts. Copy or download them.' },
        { title: 'Make slides', text: 'Open the key points in the editor and get a designed, editable deck that summarises the video.' },
      ]}
      faqs={[
        { q: 'Can I just paste a YouTube link?', a: 'Yes, for public videos. Google’s own Gemini API watches the video from its public link and we turn what it finds into key points. We never download the video or read YouTube’s pages ourselves.' },
        { q: 'Is this a YouTube video to PowerPoint converter?', a: 'Yes. Paste a public YouTube link and the tool works as a YouTube video to PowerPoint converter: it reads the video, pulls out the key points, and turns them into a slide outline you can make into a designed deck.' },
        { q: 'How long can the video be?', a: 'Up to 30 minutes without an account, and a few videos a day. Signed in, your plan sets the longest video (30 minutes on the free plan, up to 2 hours on Premium) and each started 10 minutes uses credits.' },
        { q: 'What about private, unlisted or age-restricted videos?', a: 'Google’s API reads public videos only, so the tool says when it cannot open one. Use the “No link? Paste the transcript” tab: copy the transcript from YouTube (…more under the title, then Show transcript) or load a caption file (.srt, .vtt).' },
        { q: 'Is it free?', a: 'Yes. Key points from a link (up to 30 minutes) and cleaning a pasted transcript are free with no sign-up. Making the full deck uses the free plan’s credits.' },
        { q: 'What happens to the key points or my transcript?', a: 'They are kept for one hour so the editor can use them, and removed if you do not continue. We do not train models on them.' },
      ]}
      related={[{ href: '/free-tools/video-to-ppt', label: 'Video to PPT' }, { href: '/free-tools/text-to-ppt', label: 'Text to PPT' }, { href: '/ai-ppt-maker', label: 'Free AI PPT maker' }, { href: '/templates', label: 'Free presentation templates' }]}
    >
      <YoutubeTool />
    </ToolShell>
  )
}
