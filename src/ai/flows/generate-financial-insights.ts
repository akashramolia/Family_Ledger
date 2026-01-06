'use server';

/**
 * @fileOverview AI-powered financial insights generator based on transaction history.
 *
 * - generateFinancialInsights - A function that generates financial insights for a family member.
 * - FinancialInsightsInput - The input type for the generateFinancialInsights function.
 * - FinancialInsightsOutput - The return type for the generateFinancialInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FinancialInsightsInputSchema = z.object({
  familyId: z.string().describe('The ID of the family.'),
  memberId: z.string().describe('The ID of the family member.'),
  transactionHistory: z
    .string()
    .describe(
      'A string containing the transaction history of the family member.'
    ),
});
export type FinancialInsightsInput = z.infer<typeof FinancialInsightsInputSchema>;

const FinancialInsightsOutputSchema = z.object({
  insights: z.string().describe('AI-generated financial insights.'),
});
export type FinancialInsightsOutput = z.infer<typeof FinancialInsightsOutputSchema>;

export async function generateFinancialInsights(
  input: FinancialInsightsInput
): Promise<FinancialInsightsOutput> {
  return generateFinancialInsightsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'financialInsightsPrompt',
  input: {schema: FinancialInsightsInputSchema},
  output: {schema: FinancialInsightsOutputSchema},
  prompt: `You are an AI financial advisor. Analyze the transaction history of the family member and provide personalized insights.

  Transaction History: {{{transactionHistory}}}

  Based on the transaction history, identify potential overspending areas, saving opportunities, and provide actionable recommendations for improving their financial health.
  Make sure to mention the family and member id to personalize the advice.
  Family ID: {{{familyId}}}
  Member ID: {{{memberId}}}
  `,
});

const generateFinancialInsightsFlow = ai.defineFlow(
  {
    name: 'generateFinancialInsightsFlow',
    inputSchema: FinancialInsightsInputSchema,
    outputSchema: FinancialInsightsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
