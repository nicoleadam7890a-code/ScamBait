'use server';

/**
 * @fileOverview Detects potential scam messages from the Mock Scammer API.
 *
 * - detectScamMessage - A function that determines if a message is a scam.
 * - DetectScamMessageInput - The input type for the detectScamMessage function.
 * - DetectScamMessageOutput - The return type for the detectScamMessage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectScamMessageInputSchema = z.object({
  message: z.string().describe('The message to analyze for scam indicators.'),
});
export type DetectScamMessageInput = z.infer<typeof DetectScamMessageInputSchema>;

const DetectScamMessageOutputSchema = z.object({
  isScam: z.boolean().describe('Whether the message is likely a scam.'),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe('Confidence level that the message is a scam (0 to 1).'),
  reason: z.string().describe('The reasoning behind the scam detection.'),
});
export type DetectScamMessageOutput = z.infer<typeof DetectScamMessageOutputSchema>;

export async function detectScamMessage(input: DetectScamMessageInput): Promise<DetectScamMessageOutput> {
  return detectScamMessageFlow(input);
}

const detectScamMessagePrompt = ai.definePrompt({
  name: 'detectScamMessagePrompt',
  input: {schema: DetectScamMessageInputSchema},
  output: {schema: DetectScamMessageOutputSchema},
  prompt: `You are an expert in detecting scams in real-time voice conversations. The following is a transcript of what a person is saying. Analyze it for scam indicators. The transcript may be incomplete.

Transcript: {{{message}}}

Respond in a JSON format that indicates whether the message contains scam-like language, your confidence level (0 to 1), and the reason for your determination. Focus on urgency, requests for money or personal information, and other common verbal scam tactics.`,
});

const detectScamMessageFlow = ai.defineFlow(
  {
    name: 'detectScamMessageFlow',
    inputSchema: DetectScamMessageInputSchema,
    outputSchema: DetectScamMessageOutputSchema,
  },
  async input => {
    const {output} = await detectScamMessagePrompt(input);
    return output!;
  }
);
