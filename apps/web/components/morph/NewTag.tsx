/**
 * Marks a template of the latest batch. On a picture it sits in the right corner (the covers' titles start at the left) and is hidden from screen readers: the picture's own text says "new".
 */
export function NewTag({ on }: { on?: 'picture' | 'small-picture' }) {
  const size = on === 'small-picture' ? 'absolute right-1 top-1 rounded border px-1 text-[10px] leading-4' : `rounded-md border-2 px-2 py-0.5 text-xs ${on ? 'absolute right-2 top-2' : ''}`
  return <span aria-hidden={!!on || undefined} className={`inline-block border-foreground bg-secondary font-heading font-extrabold text-foreground ${size}`}>New</span>
}
