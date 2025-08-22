'use server';
/**
 * @fileOverview A research assistant AI agent.
 *
 * - researchTopic - A function that handles the research process.
 * - ResearchTopicInput - The input type for the researchTopic function.
 * - ResearchTopicOutput - The return type for the researchTopic function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {search} from '@/tools/search';

const ResearchTopicInputSchema = z.object({
  topic: z.string().describe('The topic to research.'),
});
export type ResearchTopicInput = z.infer<typeof ResearchTopicInputSchema>;

const ResearchTopicOutputSchema = z.object({
  summary: z
    .string()
    .describe('A summary of the research findings for the topic.'),
});
export type ResearchTopicOutput = z.infer<typeof ResearchTopicOutputSchema>;

export async function researchTopic(
  input: ResearchTopicInput
): Promise<ResearchTopicOutput> {
  return researchTopicFlow(input);
}

const researchTool = ai.defineTool(
  {
    name: 'search',
    description: 'Searches the web for the given query.',
    inputSchema: z.object({query: z.string()}),
    outputSchema: z.string(),
  },
  async input => {
    return JSON.stringify(await search(input.query));
  }
);

const researchTopicFlow = ai.defineFlow(
  {
    name: 'researchTopicFlow',
    inputSchema: ResearchTopicInputSchema,
    outputSchema: ResearchTopicOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `You are a research assistant. Research the following topic and provide a summary of your findings.
Topic: ${input.topic}`,
      tools: [researchTool],
      output: {
        schema: ResearchTopicOutputSchema,
      },
    });

    if (!output) {
      throw new Error('Failed to research topic');
    }

    return output;
  }
);
