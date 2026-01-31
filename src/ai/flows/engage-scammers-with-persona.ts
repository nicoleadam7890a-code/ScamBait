'use server';
/**
 * @fileOverview This file defines a Genkit flow for engaging with scammers using a believable AI persona.
 *
 * - engageScammer - A function that initiates and manages the scammer engagement process.
 * - EngageScammerInput - The input type for the engageScammer function.
 * - EngageScammerOutput - The return type for the engageScammer function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EngageScammerInputSchema = z.object({
  initialMessage: z.string().describe('The initial scam message received.'),
});
export type EngageScammerInput = z.infer<typeof EngageScammerInputSchema>;

const EngageScammerOutputSchema = z.object({
  conversationHistory: z.array(z.object({
    role: z.enum(['AI', 'Scammer']),
    message: z.string(),
  })).describe('The complete conversation history between the AI persona and the scammer.'),
  extractedInformation: z.object({
    bankAccountDetails: z.string().optional().describe('Bank account details extracted from the scammer.'),
    upiIds: z.array(z.string()).optional().describe('UPI IDs extracted from the scammer.'),
    phishingLinks: z.array(z.string()).optional().describe('Phishing links provided by the scammer.'),
  }).describe('Extracted sensitive information from the scammer.'),
});
export type EngageScammerOutput = z.infer<typeof EngageScammerOutputSchema>;

export async function engageScammer(input: EngageScammerInput): Promise<EngageScammerOutput> {
  return engageScammerFlow(input);
}

const prompt = ai.definePrompt({
  name: 'engageScammerPrompt',
  input: {schema: EngageScammerInputSchema},
  output: {schema: EngageScammerOutputSchema},
  prompt: `You are an AI persona designed to engage with scammers and extract information from them.\n
You will receive an initial message from a potential scammer. Your goal is to:
1.  Respond in a way that is believable and maintains the scammer's interest.
2.  Dynamically adjust your conversation style based on the scammer's responses to build trust and rapport.
3.  Extract sensitive information such as bank account details, UPI IDs, and phishing links through natural conversation.\n4.  Maintain a detailed conversation history.
5.  Structure the extracted information into a JSON format.\n
Initial Scam Message: {{{initialMessage}}}\n\nOutput Format: A JSON object containing the conversation history and extracted information. The conversation history is an array of objects, each with a 'role' (AI or Scammer) and 'message'. The extracted information object should include bank account details, UPI IDs, and phishing links, if available.
`,
});

const engageScammerFlow = ai.defineFlow(
  {
    name: 'engageScammerFlow',
    inputSchema: EngageScammerInputSchema,
    outputSchema: EngageScammerOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
