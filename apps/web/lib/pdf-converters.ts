import { PPT_MAX_BYTES, PPT_MAX_PAGES } from '@/lib/pdf-limits'
import { OCR_LANGUAGES } from '@/lib/pdf-editor/ocr-info'

/**
 * Free PDF to PPT converters compared, for /free-tools/pdf-to-ppt (owner approved naming them, 2026-12-10; content brief docs/seo/briefs/pdf-to-ppt-2026-12-10.md).
 * The same method as /alternatives (lib/competitors.ts): every statement about another converter is what ITS OWN PAGE says, read on CHECKED_ON, linked as the source;
 * anything its page does not state is written "Not stated on its page", never guessed. Our own row is built from the tool's constants, so it cannot drift.
 * Re-read every source before changing a cell, and move CHECKED_ON.
 */
export const CONVERTERS_CHECKED_ON = '10 December 2026'

export interface ConverterRow { name: string; signUp: string; file: string; ocr: string; limits: string; source?: string }

const mb = (b: number) => `${Math.round(b / 1024 / 1024)} MB`

export const OURS: ConverterRow = {
  name: 'SlidesDone (this page)',
  signUp: 'None',
  file: 'Converted on your device; never uploaded',
  ocr: `Free and built in: ${OCR_LANGUAGES.length} languages`,
  limits: `${PPT_MAX_PAGES} pages, ${mb(PPT_MAX_BYTES)}, no daily limit`,
}

export const OTHER_CONVERTERS: ConverterRow[] = [
  { name: 'Adobe Acrobat online', signUp: 'None to convert; sign-in needed to edit the result', file: 'Uploaded to Adobe; deleted unless you sign in to save it (no time given)', ocr: 'Not stated on its page for free use', limits: 'Not stated on its page', source: 'https://www.adobe.com/acrobat/online/pdf-to-ppt.html' },
  { name: 'Smallpdf', signUp: 'None; editing the text in the file is a Pro feature', file: 'Uploaded; deleted after one hour', ocr: 'A separate OCR tool', limits: 'Not stated on its page', source: 'https://smallpdf.com/pdf-to-ppt' },
  { name: 'PDFgear', signUp: 'None', file: 'Uploaded (servers in the US); its page gives different deletion times', ocr: 'Free', limits: '100 MB', source: 'https://pdfgear.com/pdf-to-ppt/' },
  { name: 'WPS PDF Tools', signUp: 'Some free uses; sign in for more (number not stated)', file: 'Uploaded; deleted after processing (no time given)', ocr: 'Not stated on its page', limits: 'Not stated on its page', source: 'https://pdf.wps.com/en/pdf-tools/pdf-to-ppt/' },
  { name: 'Zamzar', signUp: 'None', file: 'Uploaded; free files kept up to 24 hours', ocr: 'Not mentioned on its page', limits: '5 MB on the upload button, 50 MB in a notice', source: 'https://www.zamzar.com/convert/pdf-to-ppt' },
]
