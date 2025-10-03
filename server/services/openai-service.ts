import OpenAI from 'openai';

export class OpenAIService {
  openai: OpenAI;

  constructor(openAIApiKey: string) {
    this.openai = new OpenAI({
      apiKey: openAIApiKey,
    });
  }

  async analyzeUrl(url: string): Promise<string | null> {
    try {
      // Validate URL format
      const parsedUrl = new URL(url);
      if (!parsedUrl.protocol.startsWith('http')) {
        throw new Error(
          'Invalid URL protocol. URL must start with http:// or https://',
        );
      }
      const prompt = `Given this URL: ${url}, can you give me the following fields in json:
        description: A brief description that includes:
           - Any shipping information if available
           - Direct product specifications
        title: A clear factual title that includes the product name,
        price: the currentPrice of the product,
        originalPrice: the original price of the product, if there was a discount
        - Remove the Dollar Sign of the price or original price
`;
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'You are a helpful assistant that creates factual deal posts based on webpage content. Only include information directly from the webpage, no analysis or commentary.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        response_format: { type: 'json_object' },
      });

      return completion.choices[0].message.content;
    } catch (error) {
      console.error('Unknown error', error);
      return null;
    }
  }
}
