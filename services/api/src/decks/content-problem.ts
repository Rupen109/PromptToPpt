/** The written slides cannot be made into a deck as they are; every problem names its slide, so whoever wrote them can put it right. Nothing was saved. */
export class ContentProblem extends Error {
  constructor(readonly problems: string[]) { super(problems.join('\n')) }
}
