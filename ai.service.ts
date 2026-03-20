import OpenAI from ;
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ModerationResult {
  is_toxic: boolean;
  moderated_text: string;
}

export async function moderateMessage(text: string): Promise<ModerationResult> {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a professional communication assistant for teachers. 
          Your task is to analyze messages from parents to teachers.
          1. Detect if the message is toxic, aggressive, or disrespectful.
          2. Rewrite the message to be polite, professional, and constructive, while preserving the original intent.
          3. Return ONLY a JSON object with the following structure:
          {
            "is_toxic": boolean,
            "moderated_text": "string"
          }`,
        },
        {
          role: 'user',
          content: text,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No content received from OpenAI');
    }

    return JSON.parse(content) as ModerationResult;
  } catch (error) {
    console.error('AI Moderation Error:', error);
    // Fallback in case of error
    return {
      is_toxic: false,
      moderated_text: text,
    };
  }
}
