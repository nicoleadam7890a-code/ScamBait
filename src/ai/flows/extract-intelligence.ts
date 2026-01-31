'use server';

/**
 * @fileOverview Extracts intelligence from a conversation with a potential scammer.
 *
 * - extractIntelligence - A function that analyzes a conversation and extracts key information.
 * - ExtractIntelligenceInput - The input type for the extractIntelligence function.
 * - ExtractIntelligenceOutput - The return type for the extractIntelligence function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MessageSchema = z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
});

const ExtractIntelligenceInputSchema = z.object({
  conversation: z.array(MessageSchema).describe('The full conversation history.'),
});
export type ExtractIntelligenceInput = z.infer<typeof ExtractIntelligenceInputSchema>;

const ExtractedInfoSchema = z.object({
    type: z.string().describe('The type of information extracted (e.g., "Phone Number", "Bank Name", "Urgency Signal").'),
    value: z.string().describe('The extracted piece of information.'),
    confidence: z.number().min(0).max(1).describe('Confidence level of the extraction.'),
});

const ExtractIntelligenceOutputSchema = z.object({
  extractedInfo: z.array(ExtractedInfoSchema).describe('A list of extracted pieces of intelligence.'),
  summary: z.string().describe('A brief summary of the scammer\'s objective.'),
});
export type ExtractIntelligenceOutput = z.infer<typeof ExtractIntelligenceOutputSchema>;

export async function extractIntelligence(input: ExtractIntelligenceInput): Promise<ExtractIntelligenceOutput> {
  return extractIntelligenceFlow(input);
}

const extractIntelligencePrompt = ai.definePrompt({
  name: 'extractIntelligencePrompt',
  input: {schema: ExtractIntelligenceInputSchema},
  output: {schema: ExtractIntelligenceOutputSchema},
  prompt: `You are an intelligence analyst. Your task is to extract key information from this conversation with a suspected scammer. Identify things like names, locations, phone numbers, bank details, the specific scam tactic being used, and any attempts to create urgency.

Conversation:
{{#each conversation}}
{{role}}: {{{content}}}
{{/each}}

Provide a summary of the scammer's likely objective and a list of extracted data points with confidence scores.`,
});

const extractIntelligenceFlow = ai.defineFlow(
  {
    name: 'extractIntelligenceFlow',
    inputSchema: ExtractIntelligenceInputSchema,
    outputSchema: ExtractIntelligenceOutputSchema,
  },
  async input => {
    const {output} = await extractIntelligencePrompt(input);
    if (!output) {
        throw new Error("Failed to get a response from the model.");
    }
    return output;
  }
);
