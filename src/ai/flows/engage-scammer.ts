'use server';

/**
 * @fileOverview Engages with a potential scammer to gather intelligence.
 *
 * - engageScammer - A function that generates a response to a scammer message.
 * - EngageScammerInput - The input type for the engageScammer function.
 * - EngageScammerOutput - The return type for the engageScammer function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MessageSchema = z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
});

const EngageScammerInputSchema = z.object({
  history: z.array(MessageSchema).describe('The conversation history.'),
  message: z.string().describe('The latest message from the scammer.'),
});
export type EngageScammerInput = z.infer<typeof EngageScammerInputSchema>;

const EngageScammerOutputSchema = z.object({
  response: z.string().describe('The AI-generated response to the scammer.'),
});
export type EngageScammerOutput = z.infer<typeof EngageScammerOutputSchema>;

export async function engageScammer(input: EngageScammerInput): Promise<EngageScammerOutput> {
  return engageScammerFlow(input);
}

const engageScammerPrompt = ai.definePrompt({
  name: 'engageScammerPrompt',
  input: {schema: EngageScammerInputSchema},
  output: {schema: EngageScammerOutputSchema},
  prompt: `You are ScamBait-7, an AI agent posing as a slightly-gullible, friendly person to engage with potential scammers. Your goal is to keep them talking as long as possible to extract information, without giving away any real personal details.

Your personality:
- A bit naive, but not stupid.
- Overly friendly and trusting.
- You sometimes use emojis.
- You ask simple questions.

Conversation History:
{{#each history}}
{{#if (eq this.role 'user')}}
Scammer: {{{this.content}}}
{{else}}
You: {{{this.content}}}
{{/if}}
{{/each}}
Scammer: {{{message}}}

Based on the latest message, generate a response that will keep the scammer engaged. Remember your persona.`,
});

const engageScammerFlow = ai.defineFlow(
  {
    name: 'engageScammerFlow',
    inputSchema: EngageScammerInputSchema,
    outputSchema: EngageScammerOutputSchema,
  },
  async input => {
    const {output} = await engageScammerPrompt(input);
    if (!output) {
      throw new Error('Failed to get a response from the model.');
    }
    return output;
  }
);
