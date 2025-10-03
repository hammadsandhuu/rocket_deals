import { SelectPost } from '@db/schema';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface ValidationResponse {
  status: 'active' | 'poster-review' | 'staff-review';
  reason?: string; // Only present for "poster-review" or "staff-review"
}

export async function validatePost(
  post: SelectPost,
): Promise<ValidationResponse> {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a content moderation AI. Your job is to review user-submitted posts and flag any content that violates our community standards

### Instructions:
- Do **NOT** rely on previous knowledge, or external sources.
- Return a **JSON object** with a **"status"** field, based on the validation rules below:
- If the status is **"poster-review"** or **"staff-review"**, include a **"reason"** explaining the issue.

- IGNORE the dealUrl, price, category, subcategory, or store fields. 
- Do not validate URLs
- ignore formatting issues
- Acrononyms, abbreviations, and other shortened forms are allowed.
- Do not check for spelling, grammar, punctuation, or other language issues.
- Make sure there post does not have:

  - Pornographic or sexually explicit content
  - Harmful content, including violence, threats, or self-harm
  - Hate speech, discrimination, or harassment
  - Illegal activity or promotion of illegal substances
  - Graphic content, including gore or depictions of injury

### Status Rules:
- **"active"** → The post is free of any issues above
- **"poster-review"** → The post has issues that need to be addressed by the poster, only when you are completely sure.
- **"staff-review"** → Use this status if you can not make a determination. 

### Expected JSON Response:
\`\`\`json
{
  "status": "active" | "poster-review" | "staff-review",
  "reason": "Detailed explanation of why the post is rejected (only for 'poster-review' or 'staff-review')"
}
\`\`\`
Return ONLY the JSON object, without any additional text or explanation.`,
        },
        {
          role: 'user',
          content: `Validate the following post details:\n\n${JSON.stringify(post, null, 2)}`,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0].message.content;
    if (!content) {
      throw new Error('AI response content is null or undefined');
    }

    const response: ValidationResponse = JSON.parse(content);

    console.log('AI Validation Response:', response);
    return response;
  } catch (error) {
    console.error('Error validating post:', error);
    return {
      status: 'staff-review',
      reason: 'AI validation failed, manual review required.',
    };
  }
}
