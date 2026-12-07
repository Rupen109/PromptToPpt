import { describe, expect, it } from 'vitest'
import { signupSource } from './signup-source.ts'

describe('signupSource', () => {
  it('keeps a blog tag in our shape', () => {
    expect(signupSource('blog-how-to-turn-a-pdf-into-a-presentation')).toBe('blog-how-to-turn-a-pdf-into-a-presentation')
    expect(signupSource('  Blog-Prompt-To-PPT ')).toBe('blog-prompt-to-ppt')
  })
  it('drops anything else: free text, URLs, markup, other prefixes, too long, not a string', () => {
    for (const bad of ['', 'hello world', 'https://evil.example/x', '<script>', 'blog-', 'blog--x', 'blog-a_b', 'news-x', 'blog-' + 'a'.repeat(90), 42, null, undefined, { a: 1 }]) expect(signupSource(bad)).toBeNull()
  })
})
