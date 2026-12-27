import { describe, expect, it } from 'vitest'
import { cleanMessage, repairMessage } from './clean.ts'

describe('step 1: the message is made readable without changing a word', () => {
  it('invisible characters, odd spaces, runs of spaces, shouting punctuation and markdown marks', () => {
    expect(cleanMessage('Make\u200B  the   title\u00A0 bigger!!!')).toBe('Make the title bigger!')
    expect(cleanMessage('  **make** slide 3 shorter ...... ')).toBe('make slide 3 shorter ...')
    expect(cleanMessage('delete slide 3 .')).toBe('delete slide 3.')
    expect(cleanMessage('Add a slide:\n\n\n\nQ1 10\r\nQ2 20')).toBe('Add a slide:\n\nQ1 10\nQ2 20')
    expect(cleanMessage('ｍａｋｅ it bigger')).toBe('make it bigger') // full-width letters
  })
  it('a message that is not Latin keeps its letters (only spaces are cleaned)', () => {
    expect(cleanMessage('स्लाइड 3   को   छोटा करो')).toBe('स्लाइड 3 को छोटा करो')
    expect(repairMessage('स्लाइड 3 को छोटा करो')).toBe('स्लाइड 3 को छोटा करो')
  })
})

describe('step 2: only the assistant\'s own words are repaired', () => {
  const fixes: [string, string][] = [
    ['maek slied 3 shorter', 'maek slide 3 shorter'], // ("maek" is not vocabulary: the model reads it; a short word is only repaired when two letters are swapped)
    ['change the bakground to blue', 'change the background to blue'],
    ['make it more persuasve', 'make it more persuasive'],
    ['trasnlate slide 2 to Hindi', 'translate slide 2 to Hindi'],
    ['sl ide 3 and back ground', 'slide 3 and background'],
    ['delete sli de 4', 'delete slide 4'],
    ['make slide3 shorter', 'make slide 3 shorter'],
    ['slide #3 and slide-4', 'slide 3 and slide 4'],
    ['slides3to5 shorter', 'slides 3 to 5 shorter'],
    ['sl*ide 3 and re-write it', 'slide 3 and rewrite it'],
    ['sl1de 3 b@ckground', 'slide 3 background'],
    ['sliiide 2 is boooring', 'slide 2 is boooring'],
    ['MAKE THE TITEL BIGER', 'MAKE THE TITLE BIGGER'],
    ['Change the Titel', 'Change the Title'],
  ]
  for (const [typed, want] of fixes) it(`"${typed}"`, () => expect(repairMessage(typed)).toBe(want))

  it('a word of the vocabulary with its normal ending is a real word: "I deleted it" is not "delete it"', () => {
    for (const s of ['i deleted the team slide by mistake get it back', 'i removed the title and moved the chart', 'the slide i duplicated is translated already', 'deleting and rewriting slides']) expect(repairMessage(s)).toBe(s)
  })

  it('never touches a topic, a name, a number, a colour, an address, quoted text or a real word', () => {
    for (const s of [
      'add a slide about margetting funnels for Acme Corp',
      'make the side panel and the slice bigger',
      'change the title to "Our Compeition and Teh Market"',
      "use 'Sliide Deck' as the heading",
      'set the colour to #1E3A8A',
      'link it to example.com/slidee and mail me@slied.io',
      'chat with the team about the chart',
      'the tile on slide 4',
      'add a Slido poll',
      'we have 3d models of the products',
    ]) expect(repairMessage(s)).toBe(s)
  })
  it('does not join words that are two real words ("the me")', () => {
    expect(repairMessage('give me the me time')).toBe('give me the me time')
  })
  it('a repaired message keeps its quoted text exactly as typed while the rest is repaired', () => {
    expect(repairMessage('chnage the titel to "Teh Futre of Slied"')).toBe('change the title to "Teh Futre of Slied"')
  })
})
