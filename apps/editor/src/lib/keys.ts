/**
 * Keyboard hints that are true on the device in hand: ⌘ on a Mac or iPad, Ctrl elsewhere, and no key at all on a phone or tablet without a keyboard or
 * mouse (there the toolbar's undo arrow is the way back). One place, so no panel tells a phone user to press ⌘Z or a Windows user to press ⌘.
 */
export const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** a touch screen with no mouse or trackpad attached (a keyboard usually brings one): keyboard hints are left out */
export const touchOnly = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches

/** "⌘Z" / "Ctrl+Z" */
export const undoKeys = () => (mac ? '⌘Z' : 'Ctrl+Z')

/** the end of a sentence telling how to take a change back, e.g. `Applied. ${undoHint()}` */
export const undoHint = () => (touchOnly() ? 'Undo with the undo arrow in the toolbar.' : `Undo with ${undoKeys()}.`)

/** how to send a multi-line message from the keyboard, or nothing on a touch screen (the Send button is the way) */
export const sendKeysHint = () => (touchOnly() ? '' : `${mac ? '⌘' : 'Ctrl'}+Enter to send`)
