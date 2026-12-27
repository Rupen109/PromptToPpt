import type { Task } from './understand.ts'

/**
 * WHAT PEOPLE ASK THE CHAT FOR THAT THE APP DOES ELSEWHERE, OR NOT AT ALL (2026-12-24, ninth prompt list). A password, a PDF with the notes, a live gold rate, "keep it under 5 MB": none is a change to a
 * slide, and a model that finds no family for it picks the nearest one (it locks every slide, writes speaker notes, types a made-up rate) and the answer says "Done". Each request is one row here:
 * how the words say it (`says`), the task families that are only a guess at it (`near`, dropped), the plain answer (`label` + `instead`, or `say` when it CAN be had), and the button that takes the
 * person closest (`button`). The model names the row by its id (`asks`), in any wording and language; the words are a second check in code for the times it does not. The ANSWER is always this table's, never the model's; other parts of the message are kept.
 * A new limit of the product is a new row, never a new rule.
 */
export interface AppRequest {
  id: string
  /** what the person asks for, in a few words, for the model: it answers with the id */
  asks: string
  /** the step of the understanding that is told about it: the first one, unless it is about an object on a slide */
  step?: 'object' | 'both'
  says: (t: string) => boolean
  /** the task families a model reaches for instead */
  near: readonly string[]
  /** not possible from the chat: what it is, and the way to it */
  label?: string
  instead?: string
  /** possible with the button below: what to know about it */
  say?: string
  /** the prepared button, as a workflow task's values */
  button?: (o: { slides: number[]; current: number | null }) => Record<string, unknown>
}
const both = (...res: RegExp[]) => (t: string) => res.every((re) => re.test(t))
const not = (f: (t: string) => boolean, ...res: RegExp[]) => (t: string) => f(t) && !res.some((re) => re.test(t))
/** the words ask for CONTENT about the thing ("a slide about password security"), not for the thing */
const CONTENT = /\b(?:slides?|points?|bullets?|sections?|paragraphs?|text|titles?|headings?|lines?|tables?|words?)\s+(?:about|on\s+(?!\d|slides?\b|page))|\b(?:add|make|create|write)\b[^.]{0,30}\bslide\b[^.]{0,20}\b(?:about|on|explaining)\s+(?!slide)|\b(?:add|mention|say|write|show|explain|state)(?:ing)?\s+(?:that|how|why)\b/i
const SHARE = () => ({ action: 'share' })

export const APP_REQUESTS: AppRequest[] = [
  { id: 'password', asks: 'a password, PIN or lock on the FILE or link, so others cannot open it', near: ['lock_slide', 'workflow', 'text'], says: not(both(/\bpass\s?(?:word|code)s?\b/i, /\b(?:put|set|add|protect\w*|lock\w*|need|give|want|with|open|laga\w*)\b/i, /\b(?:ppt|pptx|pdf|deck|presentation|file|link|this|it)\b/i), CONTENT, /["“'].*pass/i),
    label: 'a password inside the file', instead: 'the share link can have a password: open Share, turn on the link and set one there', button: SHARE },
  { id: 'notes_pdf', asks: 'a PDF, print or handout that shows the speaker notes', near: ['workflow', 'text'], says: not(both(/\bnotes?\b/i, /\b(?:pdf|print\w*|hand-?outs?)\b/i, /\bnotes?\b[^.]{0,40}\b(?:below|under|beside|with|on|printed|next to)\b|\b(?:pdf|print\w*|hand-?outs?)\b[^.]{0,60}\b(?:with|include|including|and|have|having|where)\b[^.]{0,30}\bnotes?\b/i), CONTENT, /\b(?:write|generate|draft|create)\b[^.]{0,30}\bnotes?\b|\bwithout\b[^.]{0,20}\bnotes?\b|\badd\b[^.]{0,20}\bnotes?\b|\bfrom\s+(?:the|this|my|that)\s+(?:attached\s+)?(?:pdf|print\w*|hand-?outs?)\b/i),
    label: 'a PDF with the speaker notes printed', instead: 'the PDF holds the slides only. Download the PowerPoint file, which keeps your notes, and print it from PowerPoint as "Notes Pages" (or save those pages as a PDF)', button: () => ({ action: 'export', format: 'pptx' }) },
  { id: 'stop_link', asks: 'switch off a share link already sent', near: ['workflow', 'undo', 'lock_slide'], says: not(both(/\blinks?\b|\b(?:stop|disable|turn\s+off|cancel)\s+(?:the\s+)?sharing\b/i, /\bstop\b|\bdisabl\w*|\bdeactivat\w*|\b(?:turn|switch)(?:ed)?\s+(?:it\s+|the\s+link\s+|that\s+link\s+|this\s+link\s+)?off\b|\brevok\w*|\bexpir\w*|\bcancel\b|\bun-?share\b|\bband\s+kar\w*/i), CONTENT, /\blinks?\s+(?:on|in|from)\s+(?:the\s+)?(?:slide|page|title|text|button|picture)|\banimat|\bunderlin/i), // (a link ON a slide is an object of the slide)
    label: 'turning off a link you already sent', instead: 'open Share and turn the link off there: whoever has it can then no longer open the presentation', button: SHARE },
  { id: 'part_as_picture', asks: 'download ONE object (a chart, a table) as a picture file', near: ['workflow', 'visual'], says: not(both(/\b(?:chart|graph|table|diagram|logo|icon)s?\b[^.]{0,60}\bas\s+(?:an?\s+)?(?:separate\s+)?(?:picture|image|photo|png|jpe?g)\b/i, /\b(?:give|download|export|save|send|get|need|want)\b/i), /\b(?:add|insert|put|use|place)\b/i),
    say: 'One object cannot be downloaded on its own: the picture shows the whole slide, and you can crop it to the part you need.', button: ({ slides, current }) => ({ action: 'export', format: 'png', ...(slides.length ? { slides: slides.join(', ') } : current ? { slides: String(current) } : {}) }) },
  { id: 'other_app', asks: 'save to or open in Google Slides, Keynote or Canva', near: ['workflow'], says: not(both(/\b(?:as|to|in|into|for|on|with)\s+(?:a\s+)?(?:google\s*slides?|g\s?slides|keynote|canva)\b/i, /\b(?:save|export|download|open|convert|give|send|want|need|get|import|move|edit|chahiye)\b/i), CONTENT, /\bslide\b[^.]{0,20}\bcompar|\bvs\b/i),
    label: 'saving straight to Google Slides, Keynote or Canva', instead: 'download the PowerPoint file and open it there (in Google Slides: File, then Import slides); it stays editable', button: () => ({ action: 'export', format: 'pptx' }) },
  { id: 'presenter_view', asks: 'see the notes privately while the audience sees the slides', near: ['text', 'workflow', 'hide_slide'], says: both(/\bnotes?\b/i, /\bpresent\w*|\bslide\s?show\b/i, /\b(?:see|view|read|visible|show\w*)\b/i, /\b(?:audience|others|only me|only i|laptop|projector|second screen|my screen)\b/i),
    say: 'While presenting, open the options menu and choose Speaker view: your notes, the next slide and the clock come up in their own window for you. Put the slides on the big screen and keep that window on your laptop.', button: () => ({ action: 'present' }) },
  { id: 'loop', asks: 'the slideshow starts again by itself at the end', near: ['transition', 'move_slide', 'motion', 'workflow'], says: not(both(/\b(?:(?:in|on)\s+(?:a\s+)?loop|(?:auto|keep)\s?-?loop(?:ing)?|loop\s+(?:it|this|the|my)|on\s+repeat|(?:play|run|show|present|go|chal\w*)\w*\b[^.]{0,30}\b(?:non-?stop|continuously|repeatedly|again\s+and\s+again)|(?:start|begin|play|go)\w*\s+(?:over|again)|again\s+from\s+(?:the\s+)?(?:first|start|beginning)|(?:back|return)\w*\s+to\s+(?:the\s+)?(?:first|start|beginning)[^.]{0,20}\b(?:itself|automatic\w*))\b/i, /\b(?:present\w*|slide\s?show|show|slides?|deck|ppt)\b/i), CONTENT, /\banimat|\bspin|\bpuls|\bblink|\btitle\b|\bpicture\b|\bphoto\b|\bicon|\bword|\btext\b|\bobject|\bnumber/i),
    label: 'making the show start again by itself from a slide', instead: 'it is a switch of the show, not of a slide: start presenting, open the options menu and choose Autoplay and Loop: after the last slide it begins again', button: () => ({ action: 'present' }) },
  { id: 'file_size', asks: 'a smaller file (MB), compress the file', near: ['element', 'workflow', 'refresh_pictures', 'picture', 'text', 'transform', 'restructure'], says: not(both(/\b(?:file|ppt|pptx|pdf|deck|presentation)\b/i, /\b(?:under|below|less\s+than|within|upto|up\s+to|max\w*|only|limit\w*|over|above|more\s+than|reduc\w*|keep|smaller|allows?)\b[^.]{0,30}\b\d+\s?(?:mb|kb)\b|\bis\s+\d+\s?mb\b|\bcompress\w*\b|\bfile\s+size\b|\b(?:heavy|large|big|huge)\b[^.]{0,25}\b(?:e-?mail|mail|upload|send|whatsapp|attach)\b/i), CONTENT, /\bcompress\w*\b[^.]{0,15}\b(?:text|words?|content|points?|bullets?|slides?)\b/i),
    label: 'making the file smaller', instead: 'the size comes from the pictures in it, and shrinking them on the slide does not change it. Send a link instead of the file: open Share, turn on the link, and there is nothing to attach', button: SHARE },
  { id: 'own_template', asks: 'use their own template FILE on this deck', near: ['template', 'brand', 'copy_design', 'palette'], says: not(both(/\b(?:our|my|company'?s?|office'?s?|college'?s?|school'?s?|corporate|client'?s?)\b[^.]{0,30}\btemplate\b/i, /\b(?:file|computer|laptop|pptx?|upload\w*|i\s+have|have\s+it)\b/i), CONTENT),
    label: 'putting your own template file on this presentation', instead: 'to START a presentation from it, go to the home page, choose "Use a file\'s design" and upload it. For this presentation, attach a picture of one of its slides and say "make my slides look like this", or put your colours, fonts and logo in a brand kit (Brand tab) and say "apply my brand"' },
  { id: 'comment_reply', asks: 'post a reply to a comment', near: ['comment', 'text'], says: not(both(/\b(?:reply|respond|answer)\b[^.]{0,40}\bcomments?\b|\bcomments?\b[^.]{0,40}\b(?:reply|respond|answer)\b/i, /\bcomments?\b(?!\s+(?:slides?|pages?|section))/i), /\b(?:draft|suggest|write|prepare)\b|\breply\s+rates?\b/i, CONTENT),
    label: 'posting a reply to a comment', instead: 'a reply goes out in your name, so it is yours to post: open the Comments panel, find that comment and type it there' },
  { id: 'copy_deck', asks: 'a copy of the WHOLE presentation', near: ['duplicate_slide', 'workflow', 'add_slide'], says: not((t) => /\b(?:copy|duplicate|clone)\s+(?:of\s+)?(?:(?:this|the|my|whole|entire|full|complete)\s+){1,3}(?:ppt|deck|presentation|file)\b(?!['’]s|\s+(?:slides?|style|theme|colou?rs?|design|titles?|names?|headings?|text|fonts?|logo))/i.test(t), CONTENT),
    label: 'a copy of the whole presentation', instead: 'open the menu at the top and choose "Duplicate presentation": the copy opens on its own and this one stays as it is' },
  { id: 'new_deck', asks: 'start ANOTHER, separate presentation', near: ['rewrite_deck', 'add_slide', 'transform', 'template'], says: (t) => /\b(?:make|create|start|build|generate|prepare|need|want)\s+(?:me\s+)?(?:a\s+(?:brand\s+)?(?:new|separate|fresh|different)|another)\s+(?:ppt|deck|presentation)\b(?!\s+(?:design|look|theme|style|title|name|template|layout|slides?|cover))/i.test(t),
    label: 'starting a new presentation', instead: 'this chat changes the presentation that is open. Go to your presentations, choose to create a new presentation and type the topic there; this one stays as it is' },
  { id: 'older_version', asks: 'go back to how the deck was on an earlier day', near: ['undo', 'history', 'rewrite_deck'], says: both(/\b(?:yesterday|last\s+(?:week|night|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this\s+morning|\d+\s+(?:days?|hours?|weeks?)\s+(?:ago|back)|older\s+version|previous\s+version)\b/i, /\b(?:take|bring|go|get|put|roll)\b[^.]{0,20}\bback\b|\brevert\b|\brestore\b/i),
    label: 'going back to an earlier day', instead: 'open the menu at the top and choose "Version history": pick the version by its time and restore it' },
  { id: 'live_data', asks: 'a LIVE or self-updating figure (price, rate, score)', step: 'both', near: ['text', 'element', 'add_slide', 'visual', 'layout'], says: not(both(/\b(?:rates?|prices?|scores?|weather|news|stocks?|temperature|followers|counts?|exchange|figures?|data|numbers?)\b/i, /\b(?:updat|refresh|chang)\w*\b[^.]{0,25}\b(?:itself|automatic\w*|auto|on\s+its\s+own|daily|every\s+(?:day|hour|minute))\b|\b(?:live|real[- ]?time)\s+(?:rates?|prices?|scores?|weather|news|stocks?|data|figures?|numbers?)\b/i), CONTENT),
    label: 'a figure that updates by itself', instead: 'nothing on a slide is live: tell me the figure and its date (for example "put 7,200 per gram, 3 June on slide 5") and I will show it' },
  // (a comparison is drawn with two sides, and no layout has three columns of points; a table has as many columns as asked: round 2, 2026-12-25, it was "which object do you mean?")
  { id: 'comparison_third', asks: 'a third side or column on a comparison slide', step: 'both', near: ['element', 'text', 'layout', 'visual'], says: both(/\bcompar(?:ison|e|ing)\b/i, /\b(?:third|3rd|another|new|extra|one\s+more)\s+(?:column|side|option|box|card|group)\b/i),
    label: 'a third side on a comparison slide', instead: 'a comparison slide has two sides. To compare three, say "turn this slide into a table", then "add a column called Apps": a table takes as many columns as you need' },
  { id: 'page_of_total', asks: 'slide numbers with the total, "3 of 12", "3/12"', step: 'both', near: ['footer', 'element', 'text'], says: both(/\b(?:page|slide)s?\s*(?:no\.?|numbers?\b|num\b|count\b|#)(?![.\s]*\d)|\bnumbering\b|\bnumber\s+(?:(?:the|all|my|every|each)\s+)*(?:slide|page)s?\b/i, /\b\d+\s*(?:of|\/|out\s+of)\s*\d+\b|\b(?:with|of|and)\s+(?:the\s+)?total\b/i),
    label: 'the total beside the slide number ("3 of 12")', instead: 'the slide number is shown on its own: say "add slide numbers" and I will turn it on' },
  { id: 'axis_start', asks: 'where a chart axis starts or ends ("start at zero", "max 100"), not its title', step: 'object', near: ['element', 'visual'], says: not(both(/\b(?:axis|charts?|graphs?|scale|bars?)\b/i, /\b(?:start|begin)s?\b[^.]{0,20}\b(?:from|at|with)\s+(?:\d|zero\b)|\b(?:axis|scale)\b[^.]{0,25}\b(?:minimum|min|maximum|max|range|from\s+\d+\s+to)\b/i), /\banimat|\bsec(?:ond)?s?\b|\bslide\s+numbers?\b/i, CONTENT, /^(?![^]*\b(?:axis|scale)\b)[^]*\b(?:from|at|with)\s+(?:19|20)\d\d\b/i), // ("the chart from 2020" is about which years it shows)
    label: 'where the axis of a chart starts or ends', instead: 'the axis is worked out from the figures. I can show the figure on each bar, highlight the best one or change the chart type, so the difference is easier to see' },
]

/** the row a message is, if any (Latin script only, like every word rule) */
export const appRequest = (t: string): AppRequest | undefined => (/[^\p{Script=Latin}\P{L}]/u.test(t) ? undefined : APP_REQUESTS.find((r) => r.says(t)))

/** the ids the model may answer with, and what each means: the same rows, so what it can name and what code answers never differ. `object`: the step that reads the objects of a slide. */
export const appRequestLabels = (step: 'deck' | 'object'): string => APP_REQUESTS.filter((r) => (step === 'deck' ? r.step !== 'object' : !!r.step)).map((r) => `${r.id} = ${r.asks}`).join('; ')

/** the rows a message is: the ones the MODEL named (any wording, any language), and the one the words say for certain (so a model that missed it is still put right) */
export function requestsIn(intent: { unsupported: string[] }, t: string): AppRequest[] {
  const byWords = appRequest(t)
  return APP_REQUESTS.filter((r) => r === byWords || intent.unsupported.includes(r.id))
}

/**
 * The plan of a message that asks for one of them: the guesses at it go, the plain answer and its button come, the other parts stay. A row the model NAMED was already told apart from its tasks, so they
 * stay. A row only the words say was missed by the model: with one task or none, the whole message is the request; with more, a task is a guess at it when it is of a near family and its own words (or
 * none given) say the same.
 */
export function appRequests<I extends { tasks: Task[]; unsupported: string[]; say?: string[] | undefined }>(intent: I, t: string, o: { slides: number[]; current: number | null }): I {
  return requestsIn(intent, t).reduce<I>((x, r) => answered(x, r, t, o), intent)
}
function answered<I extends { tasks: Task[]; unsupported: string[]; say?: string[] | undefined }>(intent: I, r: AppRequest, t: string, o: { slides: number[]; current: number | null }): I {
  const named = intent.unsupported.includes(r.id), saysIt = appRequest(t) === r
  const guess = (x: Task) => saysIt && ((!named && intent.tasks.length === 1) || (r.near.includes(x.family) && (!x.phrase?.trim() || r.says(x.phrase) || !r.says(t.replace(x.phrase, ' ')))))
  const tasks = intent.tasks.filter((x) => !guess(x))
  const button = r.button?.(o)
  // (the model's own wording of the same refusal goes: one request, one answer)
  const others = intent.unsupported.filter((u) => u !== r.id && (named || (tasks.length > 0 && !r.says(u))))
  return { ...intent, tasks: button ? [...tasks, { family: 'workflow', targets: [], values: button } as unknown as Task] : tasks,
    unsupported: [...others, ...(r.label ? [r.id] : [])],
    ...(r.say ? { say: [...(intent.say ?? []), r.say] } : {}) }
}
