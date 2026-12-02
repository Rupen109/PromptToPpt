/**
 * The largest file of each kind the server takes. One place, so the server enforces them and the editor and website check them BEFORE uploading (a file the server would refuse is
 * never sent), with the same sentence. Dependency-free on purpose: the file-reading worker loads this entry and no other workspace code.
 */
const MB = 1024 * 1024
export const SOURCE_MAX_BYTES = { pdf: 10 * MB, pptx: 15 * MB, docx: 15 * MB, xlsx: 15 * MB, csv: 15 * MB } as const

/** every upload limit, by what the file is */
export const UPLOAD_MAX_BYTES = {
  ...SOURCE_MAX_BYTES,
  text: 1 * MB,
  email: 10 * MB,
  captions: 2 * MB,
  /** a picture read as a source by AI */
  image: 8 * MB,
  /** a short recording sent to the model in one piece */
  audio: 12 * MB,
  /** a video or long recording, uploaded in parts and prepared in the background */
  video: 200 * MB,
  /** a picture added to the Media library or a slide */
  picture: 8 * MB,
} as const
export type UploadKind = keyof typeof UPLOAD_MAX_BYTES

export const mb = (bytes: number) => `${Math.round(bytes / MB)} MB`

/** what a file is, from its name (the server still decides from its content; this is only for checking the size first) */
export function uploadKindOf(name: string): UploadKind | null {
  const e = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? ''
  if (e === 'pdf') return 'pdf'
  if (e === 'pptx') return 'pptx'
  if (e === 'docx' || e === 'docm') return 'docx'
  if (e === 'xlsx' || e === 'xlsm') return 'xlsx'
  if (e === 'csv' || e === 'tsv') return 'csv'
  if (e === 'eml') return 'email'
  if (e === 'srt' || e === 'vtt' || e === 'sbv') return 'captions'
  if (e === 'txt' || e === 'md' || e === 'markdown') return 'text'
  if (e === 'jpg' || e === 'jpeg' || e === 'png' || e === 'webp') return 'image'
  if (e === 'mp4' || e === 'mov' || e === 'webm') return 'video'
  if (e === 'mp3' || e === 'm4a' || e === 'wav' || e === 'ogg' || e === 'flac' || e === 'aac') return 'audio'
  return null
}

const TOO_BIG: Record<UploadKind, (max: string) => string> = {
  pdf: (m) => `That PDF is larger than ${m}. Save a smaller copy (or split it) and try again.`,
  pptx: (m) => `That PowerPoint file is larger than ${m}. Save a copy with smaller pictures and try again.`,
  docx: (m) => `That Word file is larger than ${m}. Save a copy with smaller pictures and try again.`,
  xlsx: (m) => `That workbook is larger than ${m}. Save just the sheets you need and try again.`,
  csv: (m) => `That file is larger than ${m}.`,
  email: (m) => `That email is larger than ${m}.`,
  captions: (m) => `That caption file is larger than ${m}.`,
  text: (m) => `Text files can be up to ${m}.`,
  image: (m) => `That picture is larger than ${m}. Save a smaller copy and try again.`,
  audio: (m) => `That recording is larger than ${m}. Save a shorter part, or export just the audio, and try again.`,
  video: (m) => `That recording is larger than ${m}. Save a shorter part, or export just the audio, and try again.`,
  picture: (m) => `That picture is larger than ${m}. Save a smaller copy and try again.`,
}

/** the sentence for a file of this kind that is over its limit */
export const tooBigMessage = (kind: UploadKind) => TOO_BIG[kind](mb(UPLOAD_MAX_BYTES[kind]))

/**
 * Checked in the browser before an upload: null when the size is fine, else the sentence to show. A short recording over the inline limit is not "too big": it goes the
 * background way (video), so `audio` is checked against the video limit here.
 */
export function uploadTooBig(name: string, size: number, as?: UploadKind): string | null {
  const kind = as ?? uploadKindOf(name)
  if (!kind) return null // the server names the supported types
  const max = kind === 'audio' ? UPLOAD_MAX_BYTES.video : UPLOAD_MAX_BYTES[kind]
  return size > max ? tooBigMessage(kind === 'audio' ? 'video' : kind) : null
}
