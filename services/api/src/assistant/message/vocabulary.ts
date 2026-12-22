/**
 * The words the assistant's own RULES listen for (pipeline.ts wordsDecide, capabilities): the names of things in a deck and the verbs that act on them. A person who types "sl ide",
 * "slied", "backgroud" or "persuasve" still says one of these, and only these are ever repaired (message/clean.ts): every other word, a topic, a name, a product, is left exactly as typed.
 * Lower case. Extend it when a rule starts listening for a new word; `pnpm --filter @prompttoppt/api gen:real-words` rebuilds the guard list (real-words.generated.ts) from it.
 */
export const VOCABULARY: readonly string[] = [
  // the parts of a deck
  'slide', 'slides', 'page', 'pages', 'deck', 'presentation', 'title', 'titles', 'subtitle', 'subtitles', 'heading', 'headings', 'headline', 'bullet', 'bullets', 'paragraph', 'paragraphs',
  'sentence', 'sentences', 'word', 'words', 'text', 'caption', 'label', 'labels', 'footer', 'header', 'notes', 'speaker', 'section', 'sections', 'divider', 'agenda', 'summary', 'conclusion',
  'introduction', 'picture', 'pictures', 'image', 'images', 'photo', 'photos', 'icon', 'icons', 'sticker', 'logo', 'chart', 'charts', 'graph', 'graphs', 'table', 'tables', 'column', 'columns',
  'row', 'rows', 'shape', 'shapes', 'object', 'objects', 'background', 'backgrounds', 'layout', 'layouts', 'theme', 'design', 'template', 'templates', 'animation', 'animations', 'transition',
  'transitions', 'number', 'numbers', 'timeline', 'process', 'comparison', 'metrics', 'roadmap', 'pricing', 'quote', 'testimonial', 'testimonials', 'competitor', 'competitors',
  // looks
  'font', 'fonts', 'size', 'bigger', 'smaller', 'larger', 'colour', 'colours', 'color', 'colors', 'bold', 'italic', 'underline', 'serif', 'rounded', 'centre', 'center', 'centred', 'centered',
  'align', 'aligned', 'left', 'right', 'bottom', 'middle', 'transparent', 'shadow', 'border', 'gradient', 'blur', 'highlight', 'highest', 'lowest', 'sorted', 'ascending', 'descending',
  'dark', 'light', 'playful', 'elegant', 'minimal', 'modern', 'premium', 'professional', 'casual', 'formal', 'friendly', 'persuasive', 'engaging', 'confident', 'punchy', 'consistent',
  // actions
  'delete', 'remove', 'duplicate', 'copy', 'move', 'swap', 'merge', 'split', 'translate', 'rewrite', 'reword', 'summarise', 'summarize', 'shorten', 'shorter', 'longer', 'expand',
  'simplify', 'improve', 'replace', 'change', 'insert', 'create', 'rename', 'reorder', 'hide', 'unhide', 'lock', 'unlock', 'undo', 'redo', 'apply', 'resize', 'rotate', 'flip', 'mirror',
  'proofread', 'spelling', 'grammar', 'tone', 'everything', 'everywhere', 'every', 'whole', 'entire', 'before', 'after', 'between', 'instead', 'please', 'thanks',
] as const
