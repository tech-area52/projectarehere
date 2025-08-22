'use server';
/**
 * @fileOverview AI agent that generates a quiz from a note.
 *
 * - generateQuizFromNote - A function that generates a quiz from a note's content.
 * - GenerateQuizFromNoteInput - The input type for the generateQuizFromNote function.
 * - GenerateQuizFromNoteOutput - The return type for the generateQuizFromNote function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateQuizFromNoteInputSchema = z.object({
  noteContent: z
    .string()
    .describe('The content of the note to generate a quiz from.'),
  questionCount: z.number().default(5).describe('The number of questions to generate for the quiz.'),
});
export type GenerateQuizFromNoteInput = z.infer<typeof GenerateQuizFromNoteInputSchema>;

const GenerateQuizFromNoteOutputSchema = z.object({
  quizQuestions: z.array(
    z.object({
      question: z.string().describe('The quiz question.'),
      options: z.array(z.string()).describe('The possible answers to the question.'),
      correctAnswer: z.string().describe('The correct answer to the question.'),
    })
  ).describe('The generated quiz questions.'),
});
export type GenerateQuizFromNoteOutput = z.infer<typeof GenerateQuizFromNoteOutputSchema>;

export async function generateQuizFromNote(input: GenerateQuizFromNoteInput): Promise<GenerateQuizFromNoteOutput> {
  return generateQuizFromNoteFlow(input);
}

const generateQuizFromNoteFlow = ai.defineFlow(
  {
    name: 'generateQuizFromNoteFlow',
    inputSchema: GenerateQuizFromNoteInputSchema,
    outputSchema: GenerateQuizFromNoteOutputSchema,
  },
  async ({ noteContent, questionCount }) => {
    const { output } = await ai.generate({
      prompt: `Generate a quiz with ${questionCount} questions based on the following note content. For each question, provide 4 multiple-choice options and indicate the correct answer.

Note Content:
${noteContent}`,
      output: {
        schema: GenerateQuizFromNoteOutputSchema,
      },
    });

    if (!output) {
      throw new Error("Failed to generate quiz");
    }

    return output;
  }
);
