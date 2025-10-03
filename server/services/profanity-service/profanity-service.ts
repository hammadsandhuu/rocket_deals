import { Profanity } from '@2toad/profanity';

export class ProfanityService {
  private profanity: Profanity;

  constructor() {
    this.profanity = new Profanity({
      languages: ['en'],
      wholeWord: true,
    });
  }

  containsProfanity(text: string): boolean {
    return this.profanity.exists(text);
  }
}
