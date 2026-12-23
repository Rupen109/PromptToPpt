import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { exportLine, loadPlanFacts } from '@/lib/plan-facts'
import { TextOutlineTool } from '@/components/free-tools/TextOutlineTool'
import { ToolShell } from '@/components/free-tools/ToolShell'

export const metadata: Metadata = withShare({
  title: 'ChatGPT to PPT: Turn an AI Answer into Slides',
  description: 'ChatGPT PPT maker, free: paste a ChatGPT, Gemini or Claude answer, get a clean slide-by-slide outline with the Markdown removed, then an editable deck.',
  alternates: { canonical: '/free-tools/chatgpt-to-ppt' },
})

/** the sample the "Try an example" button loads: a typical chat answer, with the opener, Markdown, emoji, a "Visual:" line and the closer this tool removes */
const EXAMPLE = `Sure! Here's a 5-slide presentation outline on reducing food waste in school canteens:

# Less Waste, Better Lunches

### **Slide 1: The problem**
- Our canteen throws away about **45 kg** of food every school day 🍛
- Most of it is rice and dal left on plates
- *Visual:* a photo of the waste bins after lunch

### **Slide 2: Why it happens**
- Portions are the same for every age
- Lunch break is only 25 minutes
- Students cannot choose what goes on the plate

### **Slide 3: What other schools did**
- Smaller first servings, free second helpings
- A "taste before you take" table
- Weekly waste weighing, shared on the notice board

### **Slide 4: Our plan for next term**
1. Two portion sizes from June
2. Lunch break extended to 35 minutes
3. A student waste team in every class

### **Slide 5: The ask**
- Approve a 3-month trial
- Goal: cut waste by half, to under 22 kg a day

Let me know if you'd like speaker notes for each slide!`

export default async function Page() {
  const f = await loadPlanFacts() // what the free plan downloads, from the live plan data (lib/plan-facts.ts)
  return (
    <ToolShell
      path="/free-tools/chatgpt-to-ppt"
      title="ChatGPT to PPT: Turn a Chat Answer into a Deck"
      intro="ChatGPT to PPT, free: paste an answer from ChatGPT, Gemini, Claude or Copilot and get a clean slide-by-slide outline, with the stars, hashes and chatty lines removed. Then make it a designed, editable presentation."
      highlights={['No sign-up for the outline', 'No AI used on the outline', 'Works with any AI chat', 'Deleted after 1 hour']}
      stepsTitle="How to turn a ChatGPT answer into a PPT"
      steps={[
        { title: 'Copy the answer', text: 'In ChatGPT, press the copy button under the answer (or select it all), then paste it here. Up to 30,000 characters.' },
        { title: 'Get a clean outline', text: '“Slide 1:” lines, headings and lists become slides and points; **bold**, ### marks, emoji, links and “Let me know if…” are removed.' },
        { title: 'Make slides', text: 'Edit the outline if you like, then open it in the editor: AI writes and designs each slide from the answer.' },
      ]}
      guide={[
        {
          title: 'How do I turn a ChatGPT answer into a PowerPoint?',
          paragraphs: [
            'Ask ChatGPT for a presentation outline as you normally would, copy its answer, and paste it in the box above. The tool reads the answer’s own structure: Markdown headings, lines like “Slide 3: Costs”, bold lines that act as headings, numbered sections such as “1. Market size: …”, bullet lists and tables. Each slide-level heading becomes a slide and the list under it becomes its points.',
            'Copied answers carry noise that does not belong on a slide. The tool removes it before outlining: the “Sure! Here’s…” opener and the “Let me know if you’d like…” closer, the ** and ### marks of Markdown, emoji, citation marks like [1], links (their words stay), and the directions ChatGPT writes for a designer, such as “Visual: a photo of…” or “Speaker notes: …”. If you pasted a whole conversation, only the AI’s answers are kept.',
            'No AI reads your text to make this outline, so it costs nothing and gives the same result every time. Your numbers, names and wording stay exactly as ChatGPT wrote them, which makes it easy to check before anything is designed.',
          ],
        },
        {
          title: 'Worked example: a 5-slide outline from ChatGPT',
          paragraphs: ['Press Try an example above to load this answer. The outline the tool returns is below; every point is the chat’s own line with the Markdown removed.'],
          table: {
            head: ['In the ChatGPT answer', 'In the outline'],
            rows: [
              ['Sure! Here’s a 5-slide presentation outline…', 'Removed (chat opener)'],
              ['# Less Waste, Better Lunches', 'The deck title'],
              ['### **Slide 1: The problem** with three bullets, one of them “*Visual:* a photo…”', 'Slide 1 “The problem”: “Our canteen throws away about 45 kg of food every school day” and “Most of it is rice and dal left on plates” (the emoji and the Visual line are gone)'],
              ['### **Slide 4: Our plan for next term** with a numbered list', 'Slide 4 with “Two portion sizes from June”, “Lunch break extended to 35 minutes”, “A student waste team in every class”'],
              ['Let me know if you’d like speaker notes…', 'Removed (chat closer)'],
            ],
          },
        },
        {
          title: 'Can ChatGPT make a PPT by itself?',
          paragraphs: [
            'ChatGPT can write the words of a presentation, and on paid plans it can sometimes produce a .pptx file by writing code. Those files are usually plain: black text on white slides, no pictures, no chart drawn from your data, and the layout breaks when a point is long. What it does best is the thinking and the outline.',
            'This tool takes that outline the rest of the way. Paste the answer, check the slide list, and the editor turns it into a designed deck: a layout chosen for each slide and text sized to fit it. You keep editing in the browser, and you can ask for changes in plain words.',
          ],
        },
        {
          title: 'Is ChatGPT to PPT free?',
          paragraphs: [`The clean outline is free with no account. Making the designed deck needs a free sign-up and uses the free plan’s monthly credits. On the free plan you can make and edit the deck in your browser. ${exportLine(f)}`],
        },
        {
          title: 'Who uses it',
          points: [
            'Students who brainstormed a talk with ChatGPT and need slides for class tomorrow.',
            'Teachers turning an AI-drafted lesson plan into lesson slides.',
            'Professionals who outlined a pitch or a report in Gemini, Claude or Copilot.',
            'Anyone who wants to check the slide order before the design is made.',
          ],
        },
        {
          title: 'Tips for the best result',
          points: [
            'Ask the chat for “a slide-by-slide outline with a title and 3 bullet points per slide”. That shape becomes the cleanest outline here.',
            'Ask for real figures from your own material and check them: the tool keeps numbers exactly as written, so a wrong number stays wrong.',
            'Copy the whole answer with the chat’s copy button; a partial selection can lose the headings.',
            'Remove slides you do not need in Edit outline before you press Make slides.',
          ],
        },
        {
          title: 'Limits, said plainly',
          points: [
            'Up to 30,000 characters of pasted text. The outline shows up to 14 slides of up to 5 points; when the answer has more, the page says so and the deck can still use all of it.',
            'An answer with no headings or lists (plain paragraphs) is split by paragraph, and the page says so.',
            'Pictures and files inside the chat are not copied with the text.',
            'The text is kept for one hour so the editor can use it, then removed if you do not continue. It is never used to train AI models.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'How do I convert a ChatGPT response into PowerPoint slides?', a: 'Copy the answer, paste it on this page and press Make my slide outline. Check the outline, then press Make slides to get a designed deck in the editor.' },
        { q: 'Can ChatGPT make a PPT?', a: 'ChatGPT writes the words of a presentation, and on some plans it can produce a plain .pptx file by writing code. To get a designed, editable deck from its answer, paste the answer here, check the outline and press Make slides.' },
        { q: 'How do I turn a ChatGPT PPT outline into slides?', a: 'If you asked for a ChatGPT PPT, you have the words but not the design. Paste the answer on this page, check the outline, and open it in the editor to get a designed, editable deck with your wording kept.' },
        { q: 'Does it work with Gemini, Claude and Copilot answers?', a: 'Yes. It reads Markdown headings, “Slide N:” lines, bold headings, numbered sections and bullet lists, which is how all of these assistants write outlines.' },
        { q: 'Why are the stars and hashes gone?', a: 'They are Markdown formatting marks that ChatGPT uses for bold text and headings. Copied as text they show up as ** and ###; the tool turns them back into plain words and slide titles.' },
        { q: 'Will it change what ChatGPT wrote?', a: 'No. The outline uses the answer’s own lines. Only formatting, chat filler and designer notes such as “Visual:” are removed.' },
        { q: 'Is it free?', a: 'Yes, the outline is free with no sign-up. Making the designed deck uses the free plan’s credits after a free sign-up.' },
        { q: 'Can I paste a whole ChatGPT conversation?', a: 'Yes. When the pasted text has “You said:” and “ChatGPT said:” lines, only the answers are kept.' },
      ]}
      related={[
        { href: '/free-tools/text-to-ppt', label: 'Text to PPT' },
        { href: '/free-tools/gamma-to-ppt', label: 'Gamma to PPT' },
        { href: '/gemini-ppt-maker', label: 'Gemini PPT maker' },
        { href: '/free-tools/notes-to-ppt', label: 'Notes to PPT' },
        { href: '/free-tools/presentation-outline-generator', label: 'Outline generator' },
        { href: '/free-tools/word-to-ppt', label: 'Word to PPT' },
        { href: '/free-templates/education-presentation-templates', label: 'Free education templates' },
      ]}
    >
      <TextOutlineTool from="chat" label="Paste the AI answer" placeholder="Paste the answer from ChatGPT, Gemini, Claude or Copilot…" example={EXAMPLE} button="Make my slide outline" busyLabel="Cleaning the answer…" source="ChatGPT answer" />
    </ToolShell>
  )
}
