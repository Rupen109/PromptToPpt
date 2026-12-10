import LIST from './template-thumbs.generated.json'

/** the size of the cover pictures: the same as THUMB_SIZE in packages/theme/src/templates/thumb.ts (thumbs.test.ts checks), written here so the browser's code does not import the theme package */
export const THUMB_PX = { width: 640, height: 360 } as const
/** the template id -> what its cover picture was made from (the picture's address carries it, so a changed picture is fetched again and an unchanged one is cached for a year) */
export const THUMB_VERSIONS = LIST as Record<string, string>
