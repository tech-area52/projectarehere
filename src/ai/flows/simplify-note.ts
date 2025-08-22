'use server';
/**
 * @fileOverview AI agent that simplifies a note.
 *
 * - simplifyNote - A function that simplifies a note's content.
 * - SimplifyNoteInput - The input type for the simplifyNote function.
 * - SimplifyNoteOutput - The return type for the simplifyNote function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SimplifyNoteInputSchema = z.object({
  noteContent: z
    .string()
    .describe('The content of the note to simplify.'),
});
export type SimplifyNoteInput = z.infer<typeof SimplifyNoteInputSchema>;

const SimplifyNoteOutputSchema = z.object({
    simplifiedContent: z.string().describe('The simplified content of the note.'),
});
export type SimplifyNoteOutput = z.infer<typeof SimplifyNoteOutputSchema>;

export async function simplifyNote(input: SimplifyNoteInput): Promise<SimplifyNoteOutput> {
  return simplifyNoteFlow(input);
}

const simplifyNoteFlow = ai.defineFlow(
  {
    name: 'simplifyNoteFlow',
    inputSchema: SimplifyNoteInputSchema,
    outputSchema: SimplifyNoteOutputSchema,
  },
  async ({ noteContent }) => {
    const { output } = await ai.generate({
      prompt: `Simplify the following note content. Make it easier to understand for a high school student. Focus on the key concepts and remove any jargon or complex sentences.

Note Content:
${noteContent}`,
      output: {
        schema: SimplifyNoteOutputSchema,
      },
    });

    if (!output) {
      throw new Error("Failed to simplify note");
    }

    return output;
  }
);
