'use server';

/**
 * @fileOverview A flow to extract sensitive information from scammer conversations.
 *
 * - extractSensitiveInformation - A function that orchestrates the information extraction process.
 * - ExtractSensitiveInformationInput - The input type for the extractSensitiveInformation function.
 * - ExtractSensitiveInformationOutput - The return type for the extractSensitiveInformation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractSensitiveInformationInputSchema = z.object({
  conversationHistory: z
    .string()
    .describe('The complete conversation history with the scammer.'),
});
export type ExtractSensitiveInformationInput = z.infer<
  typeof ExtractSensitiveInformationInputSchema
>;

const ExtractSensitiveInformationOutputSchema = z.object({
  bankAccountDetails: z
    .string()
    .describe('Bank account details extracted from the conversation.'),
  upiIds: z.string().describe('UPI IDs extracted from the conversation.'),
  phishingLinks: z
    .string()
    .describe('Phishing links extracted from the conversation.'),
});
export type ExtractSensitiveInformationOutput = z.infer<
  typeof ExtractSensitiveInformationOutputSchema
>;

export async function extractSensitiveInformation(
  input: ExtractSensitiveInformationInput
): Promise<ExtractSensitiveInformationOutput> {
  return extractSensitiveInformationFlow(input);
}

const extractInformationPrompt = ai.definePrompt({
  name: 'extractInformationPrompt',
  input: {schema: ExtractSensitiveInformationInputSchema},
  output: {schema: ExtractSensitiveInformationOutputSchema},
  prompt: `You are an intelligence analyst tasked with extracting sensitive information from a conversation with a scammer.

  Analyze the following conversation history and extract any bank account details, UPI IDs, and phishing links.

  Conversation History: {{{conversationHistory}}}

  Provide the extracted information in the following format:
  {
    bankAccountDetails: string,
    upiIds: string,
    phishingLinks: string
  }

  If no information of a certain type is found, the corresponding field should be an empty string.
  `,
});

const extractSensitiveInformationFlow = ai.defineFlow(
  {
    name: 'extractSensitiveInformationFlow',
    inputSchema: ExtractSensitiveInformationInputSchema,
    outputSchema: ExtractSensitiveInformationOutputSchema,
  },
  async input => {
    const {output} = await extractInformationPrompt(input);
    return output!;
  }
);
